import pandas as pd
import numpy as np
import zipfile, os, csv, io
import warnings
from scipy import stats
from statsmodels.stats.proportion import proportions_ztest

try:
    from charset_normalizer import from_path as _detect_charset
except ImportError:
    _detect_charset = None

UPLOAD_DIR = os.path.join(os.path.dirname(__file__), '..', 'data', 'uploads')
PROCESSED_DIR = os.path.join(os.path.dirname(__file__), '..', 'data', 'processed')
os.makedirs(UPLOAD_DIR, exist_ok=True)
os.makedirs(PROCESSED_DIR, exist_ok=True)

MAX_ROWS_FOR_FULL_LOAD = 3_000_000
ID_LIKE_TOKENS = {'id', 'index', 'serial', 'uuid', 'date', 'time'}
GROUP_KIND_QUALITY = {
    'binary_direct': 10, 'top_two': 7,
    'top_vs_rest': 5, 'numeric_median_split': 3,
}

GROUP_NAME_HINTS = {
    'country': 'geographic region', 'region': 'geographic region',
    'state': 'geographic region', 'department': 'department',
    'category': 'category', 'job': 'job role', 'title': 'job role',
    'gender': 'gender', 'segment': 'customer segment', 'type': 'type',
    'channel': 'channel', 'plan': 'plan tier', 'tier': 'tier',
    'status': 'status',
}
METRIC_PHRASES = {
    'revenue': 'revenue', 'sales': 'sales', 'amount': 'transaction amount',
    'profit': 'profit', 'price': 'pricing', 'rating': 'satisfaction rating',
    'quantity': 'purchase quantity', 'score': 'score',
    'duration': 'engagement duration', 'balance': 'balance', 'income': 'income',
}

_PUBLIC_PROFILE_KEYS = {'name', 'dtype', 'unique', 'null_pct', 'is_id_like', 'sample_values'}


# ── Robust ingestion ──────────────────────────────────────────────────────────
def _detect_encoding(path):
    if _detect_charset:
        try:
            best = _detect_charset(path).best()
            if best:
                return str(best.encoding)
        except Exception:
            pass
    return 'utf-8'


def _detect_delimiter(path, encoding):
    try:
        with open(path, 'r', encoding=encoding, errors='ignore') as f:
            sample = f.read(8192)
        return csv.Sniffer().sniff(sample, delimiters=[',', ';', '\t', '|']).delimiter
    except Exception:
        return ','


def _read_csv_robust(path):
    encodings_to_try = [_detect_encoding(path), 'utf-8', 'latin1', 'cp1252']
    seps_to_try = [_detect_delimiter(path, encodings_to_try[0]), ',', ';', '\t', '|']
    last_err = None
    for enc in dict.fromkeys(encodings_to_try):
        for sep in dict.fromkeys(seps_to_try):
            try:
                df = pd.read_csv(path, encoding=enc, sep=sep, low_memory=False, on_bad_lines='skip')
                if df.shape[1] > 1:
                    return df
            except Exception as e:
                last_err = e
                continue
    if last_err:
        raise last_err
    raise ValueError('Unable to parse file with any known encoding/delimiter combination')


def extract_and_load(raw_path, ds_id):
    if raw_path.endswith('.zip'):
        extract_dir = os.path.join(UPLOAD_DIR, ds_id, 'extracted')
        os.makedirs(extract_dir, exist_ok=True)
        with zipfile.ZipFile(raw_path) as z:
            for member in z.namelist():
                member_path = os.path.normpath(os.path.join(extract_dir, member))
                if not member_path.startswith(os.path.abspath(extract_dir)):
                    raise ValueError(f'Unsafe path in zip: {member}')
            z.extractall(extract_dir)
        csvs = [os.path.join(extract_dir, f) for f in os.listdir(extract_dir) if f.lower().endswith('.csv')]
        if not csvs:
            raise ValueError('No CSV files found inside ZIP')
        csvs.sort(key=os.path.getsize, reverse=True)
        return _read_csv_robust(csvs[0])
    return _read_csv_robust(raw_path)


def clean_dataframe(df):
    rows_before = len(df)
    df = df.loc[:, ~df.columns.str.contains('^Unnamed')]
    cols_before_null_drop = df.shape[1]
    df = df.dropna(axis=1, how='all')
    fully_null_dropped = cols_before_null_drop - df.shape[1]
    df_before_dedup = len(df)
    df = df.drop_duplicates()
    duplicates_removed = df_before_dedup - len(df)
    df.columns = [str(c).strip() for c in df.columns]
    dtype_conversions = 0
    for col in df.columns:
        if df[col].dtype == object:
            converted = pd.to_numeric(df[col], errors='coerce')
            if converted.notna().sum() > 0 and converted.notna().mean() > 0.9:
                df[col] = converted
                dtype_conversions += 1
    cleaning_summary = {
        'rows_before': rows_before,
        'duplicates_removed': duplicates_removed,
        'fully_null_columns_dropped': fully_null_dropped,
        'dtype_conversions_detected': dtype_conversions,
        'rows_after': len(df),
    }
    return df, cleaning_summary


# ── Column profiling ──────────────────────────────────────────────────────────
def _is_id_like(col_name, series, n):
    name_l = col_name.lower().strip('_')
    if any(tok == name_l or name_l.endswith(f'_{tok}') or name_l.startswith(f'{tok}_') for tok in ID_LIKE_TOKENS):
        return True
    if series.nunique(dropna=True) >= n * 0.98 and n > 20:
        return True
    if pd.api.types.is_numeric_dtype(series):
        non_null = series.dropna()
        if len(non_null) > 10:
            all_int = ((non_null % 1) == 0).all()
            large_magnitude = non_null.abs().median() > 1000
            high_uniqueness = series.nunique(dropna=True) / n > 0.8
            if all_int and large_magnitude and high_uniqueness and n > 20:
                return True
    return False


def _infer_business_role(col_name, dtype, nunique, null_pct, is_id_like, series, n):
    """Structural role inference (datatype, variance, uniqueness)."""
    if dtype == 'datetime':
        return 'timestamp'
    if is_id_like:
        return 'identifier'
    if dtype == 'numeric':
        non_null = series.dropna()
        if len(non_null) < 2 or float(non_null.var()) == 0:
            return 'numeric_measure'
        # Check for code-like patterns
        if len(non_null) > 100:
            uniqueness_ratio = nunique / len(non_null)
            if uniqueness_ratio > 0.8:
                try:
                    if ((non_null % 1) == 0).all() and non_null.abs().median() > 1000:
                        return 'identifier'
                except:
                    pass
        return 'outcome_continuous'
    if dtype == 'text/id':
        return 'free_text'
    if nunique == 2:
        return 'outcome_binary'
    if 3 <= nunique <= 50:
        return 'dimension'
    return 'free_text'


def _infer_semantic_role(col_name, structural_role, series, profile_entry, all_columns):
    """
    Semantic role using STRUCTURE first (80%), names second (20%).
    Small, general keyword set — not domain-specific.
    """
    name_l = col_name.lower()
    nunique = profile_entry.get('unique', 0)
    
def _infer_semantic_role(col_name, structural_role, series, profile_entry, all_columns):
    """
    Infer semantic role using STRUCTURE first (80%), names second (20%).
    Small, general keyword set — not domain-specific.
    
    Returns: demographic, geographic, business_kpi, operational_metric, 
             intermediate_quantity, derived_component, or generic
    """
    name_l = col_name.lower()
    nunique = profile_entry.get('unique', 0)
    
    # ── BINARY VARIABLES (special handling) ───────────────────────────────
    if structural_role == 'outcome_binary' and nunique == 2:
        # NAME SIGNALS FIRST for binary (more reliable than value patterns)
        outcome_name_signals = {'churn', 'converted', 'purchased', 'subscribed', 
                               'approved', 'defaulted', 'response', 'target', 'clicked'}
        demographic_name_signals = {'senior', 'citizen', 'gender', 'sex', 'male', 'female', 
                                   'married', 'single', 'divorced'}
        
        # If name suggests outcome → business_kpi
        if any(tok in name_l for tok in outcome_name_signals):
            return 'business_kpi'
        
        # If name suggests demographic → demographic
        if any(tok in name_l for tok in demographic_name_signals):
            return 'demographic'
        
        # Check value patterns as secondary signal
        vals = series.dropna().unique()
        if len(vals) == 2:
            val_str = str(vals[0]).lower() + str(vals[1]).lower()
            # Yes/No, True/False, 0/1 with no clear name signal → demographic
            if any(x in val_str for x in ['yesno', 'truefalse', '01', '10']):
                return 'demographic'
        
        # Default: binary with no clear signals → demographic
        return 'demographic'
    
    # ── CATEGORICAL DIMENSIONS ────────────────────────────────────────────
    if structural_role == 'dimension':
        # Low cardinality (2-10 unique) → likely demographic
        if nunique <= 10:
            # Check for geographic names
            geographic_weak = {'country', 'region', 'state', 'city', 'zip', 'location', 'territory'}
            if any(tok in name_l for tok in geographic_weak):
                return 'geographic'
            return 'demographic'
        
        # Medium cardinality (11-50 unique) → likely geographic
        if 11 <= nunique <= 50:
            return 'geographic'
        
        # High cardinality categorical → generic dimension
        return 'demographic'
    
    # ── CONTINUOUS NUMERIC VARIABLES ──────────────────────────────────────
    if structural_role == 'outcome_continuous':
        non_null = series.dropna()
        
        # Check for intermediate quantities (high uniqueness + integer)
        if len(non_null) > 100:
            uniqueness_ratio = nunique / len(non_null)
            if uniqueness_ratio > 0.8:
                try:
                    if ((non_null % 1) == 0).all():
                        return 'intermediate_quantity'
                except:
                    pass
        
        # Check for low variance (code-like patterns)
        if len(non_null) > 50:
            mean_val = abs(non_null.mean())
            std_val = non_null.std()
            if mean_val > 0:
                cv = std_val / mean_val
                if cv < 0.05:
                    return 'intermediate_quantity'
        
        # NAME SIGNALS for continuous variables (tie-breaker only)
        kpi_weak = {'revenue', 'profit', 'churn', 'retention', 'conversion', 'rating', 'ratio', 'rate'}
        intermediate_weak = {'numerator', 'denominator', 'count', 'total'}
        
        if any(tok in name_l for tok in kpi_weak):
            return 'business_kpi'
        
        if any(tok in name_l for tok in intermediate_weak):
            return 'intermediate_quantity'
        
        # Default for numeric → operational_metric
        return 'operational_metric'
    
    # ── FALLBACK ──────────────────────────────────────────────────────────
    return 'generic'

def profile_columns(df):
    profile = []
    n = len(df)
    all_column_names = list(df.columns)
    for col in df.columns:
        s = df[col]
        null_pct = round(s.isna().mean() * 100, 2)
        nunique = int(s.nunique(dropna=True))
        if pd.api.types.is_numeric_dtype(s):
            dtype = 'numeric'
        elif pd.api.types.is_datetime64_any_dtype(s):
            dtype = 'datetime'
        else:
            try:
                with warnings.catch_warnings():
                    warnings.simplefilter('ignore')
                    pd.to_datetime(s.dropna().head(50), errors='raise')
                dtype = 'datetime'
            except Exception:
                dtype = 'categorical' if nunique <= max(50, n * 0.1) else 'text/id'
        id_like = _is_id_like(col, s, n) if dtype in ('numeric', 'text/id') else False
        structural_role = _infer_business_role(col, dtype, nunique, null_pct, id_like, s, n)
        semantic_role = _infer_semantic_role(col, structural_role, s, {'unique': nunique, 'null_pct': null_pct, 'is_id_like': id_like}, all_column_names)
        profile.append({
            'name': col,
            'dtype': dtype,
            'unique': nunique,
            'null_pct': null_pct,
            'is_id_like': id_like,
            'sample_values': [str(v) for v in s.dropna().unique()[:5].tolist()],
            '_structural_role': structural_role,
            '_semantic_role': semantic_role,
        })
    return profile


def _public_profile(profile):
    return [{k: v for k, v in p.items() if k in _PUBLIC_PROFILE_KEYS} for p in profile]


# ── Metric candidates ─────────────────────────────────────────────────────────
def _metric_business_score(series, col_name, non_null_count, completeness, nunique, n):
    completeness_score = completeness * 5
    non_null = series.dropna()
    distribution_score = 0.0
    if len(non_null) > 10:
        try:
            mean_val = float(non_null.mean())
            std_val = float(non_null.std())
            cv = (std_val / abs(mean_val)) if abs(mean_val) > 1e-9 else 0
            if 0.05 <= cv <= 5.0:
                distribution_score = 3.0
            elif cv < 0.05:
                distribution_score = 0.5
            else:
                distribution_score = 2.0
            uniqueness_ratio = nunique / n if n > 0 else 0
            if uniqueness_ratio > 0.9:
                distribution_score *= 0.2
            elif uniqueness_ratio > 0.5:
                distribution_score *= 0.8
        except Exception:
            distribution_score = 1.0
    sample_score = min(1.0, non_null_count / 100) * 2
    return round(completeness_score + distribution_score + sample_score, 2)


def find_metric_candidates(df, profile):
    n = len(df)
    candidates = []
    for p in profile:
        col = p['name']
        role = p.get('_structural_role', '')
        if role not in ('outcome_continuous', 'outcome_binary'):
            continue
        if role == 'outcome_continuous':
            series = df[col]
            non_null_count = int(series.notna().sum())
            variance = float(series.var()) if non_null_count > 1 else 0
            if variance == 0:
                continue
            completeness = 1 - (p['null_pct'] / 100)
            biz_score = _metric_business_score(series, col, non_null_count, completeness, p['unique'], n)
            candidates.append({
                'column': col,
                'outcome_type': 'continuous',
                'business_score': biz_score,
                'completeness': round(completeness, 3),
                'heuristic_score': round(biz_score * 0.7 + completeness * 3, 2),
                'value_type': 'numeric',
                'missing_pct': p['null_pct'],
                'variance': round(variance, 4),
            })
        elif role == 'outcome_binary':
            series = df[col].dropna()
            vals = series.unique().tolist()
            if len(vals) != 2:
                continue
            completeness = 1 - (p['null_pct'] / 100)
            non_null_count = int(series.notna().sum())
            biz_score = _metric_business_score(df[col], col, non_null_count, completeness, 2, n)
            candidates.append({
                'column': col,
                'outcome_type': 'binary',
                'business_score': biz_score,
                'completeness': round(completeness, 3),
                'heuristic_score': round(biz_score * 0.7 + completeness * 3, 2),
                'value_type': 'binary',
                'missing_pct': p['null_pct'],
                'variance': 0.0,
                '_binary_vals': vals,
            })
    candidates.sort(key=lambda c: c['heuristic_score'], reverse=True)
    return candidates


# ── Group candidates ──────────────────────────────────────────────────────────
def _group_name_hint(col_name):
    name_l = col_name.lower()
    for token, label in GROUP_NAME_HINTS.items():
        if token in name_l:
            return label
    return col_name.replace('_', ' ')


def _balanced_enough(n_a, n_b, n_total):
    min_group = min(30, max(5, int(n_total * 0.03)))
    return n_a >= min_group and n_b >= min_group


def find_group_candidates(df, profile):
    n = len(df)
    candidates = []
    for p in profile:
        col = p['name']
        role = p.get('_structural_role', '')
        if role != 'dimension' or p['dtype'] != 'categorical' or p['unique'] < 2:
            continue
        s = df[col]
        if p['unique'] == 2:
            vals = s.dropna().unique().tolist()
            n_a, n_b = int((s == vals[0]).sum()), int((s == vals[1]).sum())
            if _balanced_enough(n_a, n_b, n):
                candidates.append({
                    'column': col, 'kind': 'binary_direct',
                    'label_a': f'{col} = {vals[0]}', 'label_b': f'{col} = {vals[1]}',
                    'mask_builder': lambda df, c=col, v0=vals[0], v1=vals[1]: (df[c] == v0, df[c] == v1),
                    'balance_score': round(1 - abs(n_a - n_b) / n, 3),
                    'semantic': _group_name_hint(col),
                    'category_type': p['dtype'],
                    'missing_pct': p['null_pct'],
                })
        elif 3 <= p['unique'] <= 50:
            counts = s.value_counts()
            top_val = counts.index[0]
            n_top = int(counts.iloc[0])
            n_rest = n - n_top
            if _balanced_enough(n_top, n_rest, n):
                candidates.append({
                    'column': col, 'kind': 'top_vs_rest',
                    'label_a': f'{col} = {top_val}', 'label_b': f'{col} = Other',
                    'mask_builder': lambda df, c=col, v0=top_val: (df[c] == v0, df[c] != v0),
                    'balance_score': round(1 - abs(n_top - n_rest) / n, 3),
                    'semantic': _group_name_hint(col),
                    'category_type': p['dtype'],
                    'missing_pct': p['null_pct'],
                })
            if len(counts) >= 2:
                v0, v1 = counts.index[0], counts.index[1]
                n_a, n_b = int(counts.iloc[0]), int(counts.iloc[1])
                if _balanced_enough(n_a, n_b, n):
                    candidates.append({
                        'column': col, 'kind': 'top_two',
                        'label_a': f'{col} = {v0}', 'label_b': f'{col} = {v1}',
                        'mask_builder': lambda df, c=col, v0=v0, v1=v1: (df[c] == v0, df[c] == v1),
                        'balance_score': round(1 - abs(n_a - n_b) / n, 3),
                        'semantic': _group_name_hint(col),
                        'category_type': p['dtype'],
                        'missing_pct': p['null_pct'],
                    })
    if not candidates:
        for p in profile:
            role = p.get('_structural_role', '')
            if role in ('identifier', 'timestamp', 'ignore', 'outcome_binary'):
                continue
            if p['dtype'] == 'numeric' and not p['is_id_like'] and p['unique'] > 5:
                col = p['name']
                median = df[col].median()
                n_a = int((df[col] <= median).sum())
                n_b = int((df[col] > median).sum())
                if _balanced_enough(n_a, n_b, n):
                    candidates.append({
                        'column': col, 'kind': 'numeric_median_split',
                        'label_a': f'{col} ≤ {median}', 'label_b': f'{col} > {median}',
                        'mask_builder': lambda df, c=col, m=median: (df[c] <= m, df[c] > m),
                        'balance_score': 1.0,
                        'semantic': _group_name_hint(col),
                        'category_type': p['dtype'],
                        'missing_pct': p['null_pct'],
                    })
    candidates.sort(key=lambda c: c['balance_score'] + GROUP_KIND_QUALITY.get(c['kind'], 5) / 10, reverse=True)
    return candidates


def _format_p_value(p_value):
    if p_value < 1e-10:
        return "< 0.0001"
    elif p_value < 0.0001:
        return f"{p_value:.2e}"
    elif p_value < 0.001:
        return f"{p_value:.5f}"
    elif p_value < 0.01:
        return f"{p_value:.4f}"
    elif p_value < 0.1:
        return f"{p_value:.5f}"
    else:
        return f"{p_value:.4f}"


# ── Statistical tests ─────────────────────────────────────────────────────────
def run_statistical_test(group_a, group_b, outcome_type='continuous', binary_vals=None, test_config=None):
    if test_config is None:
        test_config = {}
    if outcome_type == 'binary':
        return _run_proportion_test(group_a, group_b, binary_vals, test_config)
    return _run_continuous_test(group_a, group_b, test_config)


def _run_continuous_test(group_a, group_b, test_config=None):
    if test_config is None:
        test_config = {}
    n_a, n_b = len(group_a), len(group_b)
    if n_a < 2 or n_b < 2:
        return None
    levene_p = stats.levene(group_a, group_b).pvalue
    test_name_cfg = test_config.get('test_name', 'Auto')
    alternative = test_config.get('alternative', 'two-sided')
    if test_name_cfg == 'Mann-Whitney':
        stat, p_value = stats.mannwhitneyu(group_a, group_b, alternative=alternative)
        test_name = 'Mann-Whitney U Test'
    elif test_name_cfg == 'Student':
        stat, p_value = stats.ttest_ind(group_a, group_b, equal_var=True, alternative=alternative)
        test_name = "Student's T-Test"
    elif test_name_cfg == 'Welch':
        stat, p_value = stats.ttest_ind(group_a, group_b, equal_var=False, alternative=alternative)
        test_name = "Welch's T-Test"
    else:
        if n_a < 30 or n_b < 30:
            stat, p_value = stats.mannwhitneyu(group_a, group_b, alternative=alternative)
            test_name = 'Mann-Whitney U Test'
        else:
            equal_var = levene_p > 0.05
            stat, p_value = stats.ttest_ind(group_a, group_b, equal_var=equal_var, alternative=alternative)
            test_name = "Student's T-Test" if equal_var else "Welch's T-Test"
    mean_a, mean_b = float(group_a.mean()), float(group_b.mean())
    std_a, std_b = float(group_a.std()), float(group_b.std())
    diff = mean_b - mean_a
    se = np.sqrt(std_a ** 2 / n_a + std_b ** 2 / n_b)
    pooled_std = np.sqrt((std_a ** 2 + std_b ** 2) / 2)
    effect_size = round(diff / pooled_std, 4) if pooled_std > 0 else 0
    p_value_raw = float(p_value)
    return {
        'test_name': test_name, 'outcome_type': 'continuous',
        'statistic': round(float(stat), 4), 'p_value': p_value_raw,
        'p_value_formatted': _format_p_value(p_value_raw),
        'difference': round(float(diff), 6),
        'confidence_interval': [round(diff - 1.96 * se, 6), round(diff + 1.96 * se, 6)],
        'effect_size': effect_size, 'significant': bool(p_value_raw < 0.05),
        'decision': 'Reject H₀' if p_value_raw < 0.05 else 'Fail to Reject H₀',
        'mean_a': round(mean_a, 4), 'mean_b': round(mean_b, 4),
        'std_a': round(std_a, 4), 'std_b': round(std_b, 4),
        'n_a': n_a, 'n_b': n_b,
    }


def _run_proportion_test(series_a, series_b, binary_vals, test_config=None):
    if test_config is None:
        test_config = {}
    if binary_vals is None or len(binary_vals) < 2:
        return None
    positive_val = binary_vals[0]
    n_a = int(series_a.notna().sum())
    n_b = int(series_b.notna().sum())
    if n_a < 5 or n_b < 5:
        return None
    count_a = int((series_a == positive_val).sum())
    count_b = int((series_b == positive_val).sum())
    prop_a = count_a / n_a if n_a else 0
    prop_b = count_b / n_b if n_b else 0
    test_name_cfg = test_config.get('test_name', 'Auto')
    if test_name_cfg == 'Chi Square':
        contingency = np.array([[count_a, n_a - count_a], [count_b, n_b - count_b]])
        try:
            stat, p_value, dof, expected = stats.chi2_contingency(contingency)
            test_name = 'Chi-Square Test'
            n_total = n_a + n_b
            cramers_v = np.sqrt(stat / (n_total * 1))
            effect_size = round(float(cramers_v), 4)
        except Exception:
            return None
    else:
        try:
            stat, p_value = proportions_ztest([count_a, count_b], [n_a, n_b])
            test_name = 'Two-Proportion Z-Test'
        except Exception:
            return None
        diff = prop_b - prop_a
        p_pool = (count_a + count_b) / (n_a + n_b) if (n_a + n_b) else 0
        se = np.sqrt(p_pool * (1 - p_pool) * (1 / n_a + 1 / n_b))
        h = 2 * (np.arcsin(np.sqrt(prop_b)) - np.arcsin(np.sqrt(prop_a)))
        effect_size = round(float(h), 4)
    diff = prop_b - prop_a
    p_pool = (count_a + count_b) / (n_a + n_b) if (n_a + n_b) else 0
    se = np.sqrt(p_pool * (1 - p_pool) * (1 / n_a + 1 / n_b))
    z_crit = stats.norm.ppf(1 - 0.025)
    ci_low = diff - z_crit * se
    ci_high = diff + z_crit * se
    p_value_raw = float(p_value)
    return {
        'test_name': test_name, 'outcome_type': 'binary',
        'statistic': round(float(stat), 4), 'p_value': p_value_raw,
        'p_value_formatted': _format_p_value(p_value_raw),
        'difference': round(float(diff), 6),
        'confidence_interval': [round(ci_low, 6), round(ci_high, 6)],
        'effect_size': effect_size, 'significant': bool(p_value_raw < 0.05),
        'decision': 'Reject H₀' if p_value_raw < 0.05 else 'Fail to Reject H₀',
        'mean_a': round(prop_a, 4), 'mean_b': round(prop_b, 4),
        'std_a': round(float(np.sqrt(prop_a * (1 - prop_a))), 4),
        'std_b': round(float(np.sqrt(prop_b * (1 - prop_b))), 4),
        'n_a': n_a, 'n_b': n_b,
    }


def build_normal_curves(mean_a, std_a, mean_b, std_b):
    std_a, std_b = std_a or 1e-9, std_b or 1e-9
    lo = min(mean_a - 4 * std_a, mean_b - 4 * std_b)
    hi = max(mean_a + 4 * std_a, mean_b + 4 * std_b)
    xs = np.linspace(lo, hi, 100)
    return {
        'x': xs.tolist(),
        'curve_a': stats.norm.pdf(xs, mean_a, std_a).tolist(),
        'curve_b': stats.norm.pdf(xs, mean_b, std_b).tolist(),
        'std_a': round(std_a, 4), 'std_b': round(std_b, 4),
    }


# ── Experiment scoring ────────────────────────────────────────────────────────
def score_experiment(group_cand, metric_cand, test_result, n_total, group_semantic_role='generic', metric_semantic_role='generic'):
    if test_result is None:
        return 0
    outcome_component = metric_cand['business_score'] / 10 * 30
    kind_quality = GROUP_KIND_QUALITY.get(group_cand['kind'], 5)
    group_component = group_cand['balance_score'] * 15 + kind_quality
    size_component = min(1.0, (test_result['n_a'] + test_result['n_b']) / n_total) * 10
    effect = abs(test_result.get('effect_size') or 0)
    effect_component = min(1.0, effect / 0.8) * 15
    significance_component = 10 if test_result['significant'] else 0
    avg_missing = (group_cand.get('missing_pct', 0) + metric_cand.get('missing_pct', 0)) / 2
    missing_component = max(0.0, 1 - avg_missing / 100) * 10
    
    # Semantic adjustments (structure-first, names-second)
    semantic_adjustment = 0.0
    if group_semantic_role in ('demographic', 'geographic'):
        semantic_adjustment += 12.0
    if metric_semantic_role == 'business_kpi':
        semantic_adjustment += 12.0
    if metric_semantic_role == 'operational_metric':
        semantic_adjustment += 6.0
    if metric_semantic_role == 'demographic':
        semantic_adjustment -= 20.0
    if metric_semantic_role == 'intermediate_quantity':
        semantic_adjustment -= 20.0
    if metric_semantic_role == 'geographic':
        semantic_adjustment -= 15.0
    
    metric_name_l = metric_cand['column'].lower()
    if 'numerator' in metric_name_l or 'denominator' in metric_name_l:
        semantic_adjustment -= 15.0
    if 'ratio' in metric_name_l or 'rate' in metric_name_l:
        if metric_semantic_role == 'business_kpi':
            semantic_adjustment += 8.0
    
    interpretability = 0.0
    if metric_cand.get('business_score', 0) >= 7:
        interpretability += 5.0
    elif metric_cand.get('business_score', 0) >= 4:
        interpretability += 3.0
    else:
        interpretability += 1.0
    if group_cand['kind'] == 'binary_direct':
        interpretability += 3.0
    elif group_cand['kind'] in ('top_two', 'top_vs_rest'):
        interpretability += 2.0
    else:
        interpretability += 0.5
    
    return round(outcome_component + group_component + size_component + effect_component + significance_component + missing_component + interpretability + semantic_adjustment, 2)


# ── Natural-language helpers ──────────────────────────────────────────────────
def _metric_phrase(col_name):
    name_l = col_name.lower()
    for token, phrase in METRIC_PHRASES.items():
        if token in name_l:
            return phrase
    return col_name.replace('_', ' ')


def _humanize(col_name):
    return col_name.replace('_', ' ').strip().title()


def generate_business_question(group_cand, metric_cand):
    outcome_type = metric_cand.get('outcome_type', 'continuous')
    metric_label = _humanize(metric_cand['column'])
    group_semantic = group_cand.get('semantic') or _humanize(group_cand['column'])
    if outcome_type == 'binary':
        if group_cand['kind'] == 'top_vs_rest':
            return f"Does {group_cand['label_a']} have a significantly different {metric_label} rate compared to all other {group_semantic} categories?"
        return f"Is the {metric_label} rate significantly different between {group_cand['label_a']} and {group_cand['label_b']}?"
    if group_cand['kind'] == 'top_vs_rest':
        return f"Does {group_cand['label_a']} produce significantly different average {metric_label} compared to all other {group_semantic} categories?"
    if group_cand['kind'] == 'numeric_median_split':
        return f"Is there a meaningful difference in average {metric_label} between the lower and upper halves of {group_semantic}?"
    return f"Does {group_semantic} significantly affect average {metric_label}? Comparing {group_cand['label_a']} against {group_cand['label_b']}."


def _build_hypothesis(group_cand, metric_cand):
    outcome_type = metric_cand.get('outcome_type', 'continuous')
    metric_label = _humanize(metric_cand['column'])
    if outcome_type == 'binary':
        return {
            'h0': f"There is no significant difference in {metric_label} rate between {group_cand['label_a']} and {group_cand['label_b']}.",
            'h1': f"There is a significant difference in {metric_label} rate between {group_cand['label_a']} and {group_cand['label_b']}.",
        }
    metric_phrase = _metric_phrase(metric_cand['column'])
    return {
        'h0': f"There is no significant difference in average {metric_phrase} between {group_cand['label_a']} and {group_cand['label_b']}.",
        'h1': f"There is a significant difference in average {metric_phrase} between {group_cand['label_a']} and {group_cand['label_b']}.",
    }


def _build_test_selection_reasoning(test_result):
    outcome_type = test_result.get('outcome_type', 'continuous')
    p_display = test_result.get('p_value_formatted') or _format_p_value(test_result['p_value'])
    if outcome_type == 'binary':
        return [
            "The outcome metric is binary (two possible values), so a proportion-comparison test is appropriate.",
            f"Group A has n = {test_result['n_a']}, Group B has n = {test_result['n_b']}.",
            "The Two-Proportion Z-Test compares the rate of the positive outcome between the two groups.",
            f"Result: {test_result['decision']} (p = {p_display}).",
        ]
    reasons = [
        "Metric is continuous, so a mean-comparison test is appropriate.",
        f"Group A has n = {test_result['n_a']}, Group B has n = {test_result['n_b']}.",
    ]
    if test_result['test_name'] == 'Mann-Whitney U Test':
        reasons.append("At least one group has fewer than 30 samples, so the non-parametric Mann-Whitney U test was used.")
    elif test_result['test_name'] == "Welch's T-Test":
        reasons.append("Levene's test indicated unequal variances, so Welch's t-test was used.")
    else:
        reasons.append("Levene's test indicated approximately equal variances, so Student's t-test was used.")
    reasons.append(f"Result: {test_result['decision']} (p = {p_display}).")
    return reasons


def _build_interpretation(test_result):
    sig = test_result['significant']
    outcome_type = test_result.get('outcome_type', 'continuous')
    effect = abs(test_result.get('effect_size') or 0)
    p_display = test_result.get('p_value_formatted') or _format_p_value(test_result['p_value'])
    if outcome_type == 'binary':
        if effect < 0.2:
            effect_label = 'negligible'
        elif effect < 0.5:
            effect_label = 'small'
        elif effect < 0.8:
            effect_label = 'medium'
        else:
            effect_label = 'large'
        prop_a = test_result['mean_a']
        prop_b = test_result['mean_b']
        return {
            'statistical_significance': f"The p-value of {p_display} is {'below' if sig else 'above'} the 0.05 threshold, so the difference in rates is {'statistically significant' if sig else 'not statistically significant'}.",
            'practical_significance': f"Effect size = {test_result.get('effect_size')} indicates a {effect_label} practical difference in the outcome rate ({prop_a:.1%} vs {prop_b:.1%}).",
            'business_interpretation': f"The {abs(prop_b - prop_a):.1%} difference in outcome rates between groups is unlikely to be due to chance." if sig and effect_label in ('medium', 'large') else f"While statistically {'significant' if sig else 'not significant'}, the practical impact is {effect_label}.",
        }
    if effect < 0.2:
        effect_label = 'negligible'
    elif effect < 0.5:
        effect_label = 'small'
    elif effect < 0.8:
        effect_label = 'medium'
    else:
        effect_label = 'large'
    return {
        'statistical_significance': f"The p-value of {p_display} is {'below' if sig else 'above'} the 0.05 threshold, so the result is {'statistically significant' if sig else 'not statistically significant'}.",
        'practical_significance': f"The effect size (Cohen's d = {test_result.get('effect_size')}) indicates a {effect_label} practical difference between groups.",
        'business_interpretation': f"The observed difference of {test_result['difference']} between groups is unlikely to be due to chance." if sig and effect_label in ('medium', 'large') else f"While statistically {'significant' if sig else 'not significant'}, the practical impact is {effect_label}.",
    }


def _build_recommendations(test_result, group_cand, metric_cand):
    outcome_type = test_result.get('outcome_type', 'continuous')
    col_label = _humanize(metric_cand['column'])
    group_label = _humanize(group_cand['column'])
    why_experiment = f"This experiment tests whether {group_label} drives differences in {col_label}."
    if outcome_type == 'binary':
        biz_value = f"Understanding whether {group_label} affects {col_label} rates can inform targeting and resource decisions."
    else:
        biz_value = f"Understanding whether {group_label} affects average {col_label} can inform pricing, segmentation, and operational decisions."
    if not test_result['significant']:
        return [why_experiment, biz_value, "No statistically significant difference was found.", "Consider collecting more data or testing a different grouping variable."]
    direction = 'higher' if test_result['difference'] > 0 else 'lower'
    if outcome_type == 'binary':
        return [why_experiment, biz_value, f"{group_cand['label_b']} shows a {direction} {col_label} rate than {group_cand['label_a']}.", "Consider running a controlled experiment to confirm causality."]
    return [why_experiment, biz_value, f"{group_cand['label_b']} shows {direction} average {col_label} than {group_cand['label_a']}.", "Consider running a controlled experiment to test causal impact."]


def _build_business_insight(group_cand, metric_cand, test_result):
    outcome_type = test_result.get('outcome_type', 'continuous')
    col_label = _humanize(metric_cand['column'])
    group_label = _humanize(group_cand['column'])
    sig = test_result['significant']
    p_display = test_result.get('p_value_formatted') or _format_p_value(test_result['p_value'])
    if outcome_type == 'binary':
        base = f"This analysis reveals whether {group_label} influences {col_label} outcomes."
    else:
        base = f"This analysis reveals whether {group_label} is a meaningful driver of {col_label}."
    if sig:
        return base + f" The significant result (p = {p_display}) suggests {group_label} is worth acting on."
    return base + f" The non-significant result (p = {p_display}) suggests {group_label} may not be the primary driver."


def _column_role(col_name, selected_group_col, selected_metric_col, profile_entry):
    if col_name == selected_group_col:
        return 'selected_group'
    if col_name == selected_metric_col:
        return 'selected_metric'
    if profile_entry.get('_structural_role') == 'identifier':
        return 'excluded_id'
    if profile_entry['is_id_like']:
        return 'excluded_id'
    return 'considered'


# ── Failure-reason classifier ─────────────────────────────────────────────────
def _failure_reason(df, profile, metric_candidates, group_candidates, scored_empty=False):
    n = len(df)
    roles = [p.get('_structural_role', 'ignore') for p in profile]
    has_datetime = any(p['dtype'] == 'datetime' for p in profile)
    has_text = any(p.get('_structural_role') == 'free_text' for p in profile)
    all_id = all(p['is_id_like'] for p in profile if p['dtype'] == 'numeric')
    numeric_cols = [p for p in profile if p['dtype'] == 'numeric']
    cat_cols = [p for p in profile if p['dtype'] == 'categorical']
    
    # Low confidence (experiments exist but not meaningful)
    if not scored_empty and not metric_candidates:
        return {
            'message': "A/B testing is not recommended for this dataset. While statistical tests could be run, no meaningful business outcomes or grouping variables were identified with sufficient confidence.",
            'reasons': [
                "Structural analysis suggests the available columns are identifiers, reference codes, or intermediate quantities rather than meaningful business metrics.",
                "The highest-ranked experiment did not meet confidence thresholds.",
            ],
            'recommendations': [
                "Consider whether your dataset contains actual business outcomes (revenue, ratings, churn, quantities) that can be meaningfully compared between groups.",
                "If you have specific hypotheses, use Custom Analysis to manually select grouping and outcome variables.",
                "Descriptive analytics (distributions, correlations) may be more appropriate for this dataset.",
            ],
        }
    
    if not numeric_cols and not metric_candidates:
        reasons = ["No numeric columns were found. A/B testing requires at least one column that measures a quantity (e.g. revenue, rating, price, duration)."]
        if has_text:
            recommendations = ["This dataset appears to contain mostly text. Consider text analytics or sentiment analysis instead.", "If you have a numeric outcome in a separate file, try joining it with this dataset."]
            alt = "text analytics or sentiment analysis"
        else:
            recommendations = ["Add a numeric outcome column (e.g. a score, amount, or rating) to enable A/B testing.", "Descriptive analytics may be more appropriate."]
            alt = "descriptive analytics"
        return {'message': f"No numeric outcome metric found. This dataset is better suited to {alt} than A/B testing.", 'reasons': reasons, 'recommendations': recommendations}
    
    if numeric_cols and not metric_candidates and all_id:
        reasons = ["All numeric columns appear to be identifiers or codes rather than business outcome metrics."]
        recommendations = ["Ensure at least one numeric column represents a real outcome (revenue, price, rating, quantity, score).", "If your dataset contains only IDs and categorical labels, descriptive analytics would be more appropriate."]
        return {'message': "All numeric columns look like identifiers rather than business metrics. A/B testing cannot be performed.", 'reasons': reasons, 'recommendations': recommendations}
    
    if not group_candidates and not scored_empty:
        if has_datetime and not cat_cols:
            reasons = ["No categorical grouping variable was found. The dataset contains date/time columns but no categorical column with a balanced split."]
            recommendations = ["This dataset looks like time-series data. Consider time-series analysis instead.", "Add a column that labels each row as belonging to a specific group."]
            return {'message': "No grouping variable found. This dataset is better suited to time-series analysis than A/B testing.", 'reasons': reasons, 'recommendations': recommendations}
        reasons = ["No categorical column with a reasonably balanced two-group split was found."]
        recommendations = ["Add a categorical column with 2–50 distinct values and a roughly balanced distribution.", "If your data has a natural time dimension, time-series analysis may be more appropriate."]
        return {'message': "No suitable grouping variable found. A/B testing requires a categorical column that splits records into two comparable groups.", 'reasons': reasons, 'recommendations': recommendations}
    
    if scored_empty:
        reasons = ["Candidate grouping variables and outcome metrics were found, but every combination produced groups too small for a reliable test.", f"The dataset has {n:,} rows total, but resulting groups are too small."]
        recommendations = ["Collect more data to increase group sizes, or use a grouping variable with a more balanced distribution.", "For very small datasets (< 100 rows), descriptive analytics may be more informative."]
        return {'message': "Groups were found but are too small for a reliable statistical test.", 'reasons': reasons, 'recommendations': recommendations}
    
    return {'message': "A/B testing could not be performed on this dataset.", 'reasons': ["The dataset does not contain the combination of a numeric outcome metric and a balanced categorical grouping variable."], 'recommendations': ["Try uploading a dataset with at least one categorical column (2–50 distinct values, balanced) and one numeric outcome column."]}


# ── No-experiment result builder ──────────────────────────────────────────────
def _no_experiment_result(df, profile, cleaning_summary, group_candidates, metric_candidates, scored_empty=False):
    failure = _failure_reason(df, profile, metric_candidates, group_candidates, scored_empty)
    candidate_groups = [{'column': c['column'], 'category_type': c.get('category_type', c['kind']), 'missing_pct': c.get('missing_pct', 0), 'balance_ratio': c['balance_score']} for c in group_candidates[:10]]
    candidate_metrics = [{'column': c['column'], 'value_type': c.get('value_type', 'numeric'), 'missing_pct': c.get('missing_pct', 0), 'variance': c.get('variance', 0)} for c in metric_candidates[:10]]
    return {
        'valid': False, 'no_experiment': True, 'message': failure['message'],
        'row_count': len(df), 'columns': _public_profile(profile),
        'cleaning_summary': cleaning_summary,
        'candidate_groups': candidate_groups, 'candidate_metrics': candidate_metrics,
        'reasons': failure['reasons'], 'recommendations': failure['recommendations'],
    }


# ── Custom Analysis Orchestration ─────────────────────────────────────────────
def analyze_custom(raw_path, ds_id, config):
    """Run a user-configured A/B test with grouping strategies and manual rules."""
    df = extract_and_load(raw_path, ds_id)
    df, cleaning_summary = clean_dataframe(df)
    if len(df) > MAX_ROWS_FOR_FULL_LOAD:
        df = df.sample(MAX_ROWS_FOR_FULL_LOAD, random_state=42)

    n_total = len(df)
    failures = []
    suggestions = []

    group_col = config.get('group_col')
    metric_col = config.get('metric_col')
    derived_expr = (config.get('derived_expr') or '').strip()
    derived_name = (config.get('derived_name') or 'Derived Metric').strip()
    use_derived_as_group = config.get('use_derived_as_group', False)
    derived_group_strategy = config.get('derived_group_strategy', 'median')
    derived_group_threshold = config.get('derived_group_threshold')
    grouping_strategy = config.get('grouping_strategy', 'existing')
    manual_rule_a = config.get('manual_rule_a', '')
    manual_rule_b = config.get('manual_rule_b', '')
    test_name = config.get('test_name', 'Auto')
    alternative = config.get('alternative', 'two-sided')
    confidence_level = float(config.get('confidence_level', 0.95))
    sample_size = config.get('sample_size')

    # Validate sample size
    if sample_size is not None:
        try:
            n_sample = int(sample_size)
            if n_sample < 1:
                failures.append('Sample size must be at least 1.')
            elif n_sample > n_total:
                failures.append(f'Sample size ({n_sample:,}) exceeds available records ({n_total:,}).')
        except (ValueError, TypeError):
            failures.append('Sample size must be a valid integer.')

    # Basic column validation
    if not use_derived_as_group and grouping_strategy == 'existing':
        if not group_col or group_col not in df.columns:
            failures.append('Grouping column is invalid or not found.')
    
    if grouping_strategy == 'manual' and (not manual_rule_a or not manual_rule_b):
        failures.append('Manual rules require both Group A and Group B expressions.')

    # Apply sampling
    if sample_size is not None and not failures:
        n_sample = int(sample_size)
        if 1 <= n_sample < len(df):
            df = df.sample(n=n_sample, random_state=42)

    profile = profile_columns(df)
    n_total = len(df)

    # Create derived metric FIRST
    if derived_expr:
        try:
            df[derived_name] = pd.eval(derived_expr, local_dict=df)
            if use_derived_as_group:
                group_col = derived_name
            elif metric_col == derived_name:
                metric_col = derived_name
        except Exception as e:
            return {
                'valid': False, 'no_experiment': True,
                'message': f'Derived metric error: {str(e)}',
                'row_count': n_total, 'columns': _public_profile(profile),
                'cleaning_summary': cleaning_summary,
                'candidate_groups': [], 'candidate_metrics': [],
                'reasons': [f'Expression invalid: {str(e)}'],
                'recommendations': ['Check column names and operators.'],
            }

    # Validate outcome column (after derived metric creation)
    if not metric_col or metric_col not in df.columns:
        failures.append('Outcome column is invalid or not found.')
        if derived_name:
            failures.append(f'Note: Derived metric "{derived_name}" was created. Check if expression uses correct column names.')

    if failures:
        return {
            'valid': False, 'no_experiment': True,
            'message': 'Custom Analysis could not be performed.',
            'row_count': n_total, 'columns': _public_profile(profile),
            'cleaning_summary': cleaning_summary,
            'candidate_groups': [], 'candidate_metrics': [],
            'reasons': failures, 'recommendations': ['Review your selections.'],
        }

    # Get semantic roles
    group_profile = next((p for p in profile if p['name'] == group_col), {})
    metric_profile = next((p for p in profile if p['name'] == metric_col), {})
    group_semantic = group_profile.get('_semantic_role', 'generic')
    metric_semantic = metric_profile.get('_semantic_role', 'generic')

    # Build group masks WITH VALIDATION
    if grouping_strategy in ('median', 'mean', 'quantile'):
        if not pd.api.types.is_numeric_dtype(df[group_col]):
            return {
                'valid': False, 'no_experiment': True,
                'message': f'Cannot use {grouping_strategy} split on non-numeric column.',
                'row_count': n_total, 'columns': _public_profile(profile),
                'cleaning_summary': cleaning_summary,
                'candidate_groups': [], 'candidate_metrics': [],
                'reasons': [f'"{group_col}" is a categorical column (not numeric).', f'{grouping_strategy.title()} Split requires a numeric column.'],
                'recommendations': ['Select "Existing Categories" strategy for categorical columns.', 'Or choose a numeric column (e.g. tenure, charges, age) for split strategies.'],
            }
    
    group_series = df[group_col]

    if use_derived_as_group:
        split_val = float(group_series.median())
        mask_a = group_series <= split_val
        mask_b = group_series > split_val
        kind = 'numeric_median_split'
        label_a = f'{group_col} ≤ {split_val:.4f}'
        label_b = f'{group_col} > {split_val:.4f}'
    elif grouping_strategy == 'median':
        split_val = float(group_series.median())
        mask_a = group_series <= split_val
        mask_b = group_series > split_val
        kind = 'numeric_median_split'
        label_a = f'{group_col} ≤ {split_val:.4f}'
        label_b = f'{group_col} > {split_val:.4f}'
    elif grouping_strategy == 'mean':
        split_val = float(group_series.mean())
        mask_a = group_series <= split_val
        mask_b = group_series > split_val
        kind = 'numeric_median_split'
        label_a = f'{group_col} ≤ {split_val:.4f}'
        label_b = f'{group_col} > {split_val:.4f}'
    elif grouping_strategy == 'quantile':
        split_val = float(group_series.quantile(0.5))
        mask_a = group_series <= split_val
        mask_b = group_series > split_val
        kind = 'numeric_median_split'
        label_a = f'{group_col} ≤ {split_val:.4f}'
        label_b = f'{group_col} > {split_val:.4f}'
    elif grouping_strategy == 'manual':
        try:
            mask_a = df.eval(manual_rule_a)
            mask_b = df.eval(manual_rule_b)
            kind = 'manual_rules'
            label_a = manual_rule_a
            label_b = manual_rule_b
        except Exception as e:
            return {
                'valid': False, 'no_experiment': True,
                'message': f'Manual rules error: {str(e)}',
                'row_count': n_total, 'columns': _public_profile(profile),
                'cleaning_summary': cleaning_summary,
                'candidate_groups': [], 'candidate_metrics': [],
                'reasons': [f'Rules invalid: {str(e)}'],
                'recommendations': ['Use valid expressions like Score <= 3.'],
            }
    elif group_series.nunique() == 2:
        vals = group_series.dropna().unique().tolist()
        mask_a = df[group_col] == vals[0]
        mask_b = df[group_col] == vals[1]
        kind = 'binary_direct'
        label_a = f'{group_col} = {vals[0]}'
        label_b = f'{group_col} = {vals[1]}'
    else:
        counts = group_series.value_counts()
        top_val = counts.index[0]
        mask_a = df[group_col] == top_val
        mask_b = df[group_col] != top_val
        kind = 'top_vs_rest'
        label_a = f'{group_col} = {top_val}'
        label_b = f'{group_col} = Other'

    # Calculate group sizes
    n_a = int(mask_a.sum())
    n_b = int(mask_b.sum())

    # Validate minimum group sizes
    if n_a < 2 or n_b < 2:
        return {
            'valid': False, 'no_experiment': True,
            'message': 'Groups too small for testing.',
            'row_count': n_total, 'columns': _public_profile(profile),
            'cleaning_summary': cleaning_summary,
            'candidate_groups': [], 'candidate_metrics': [],
            'reasons': [f'Group A: {n_a}, Group B: {n_b} (need ≥2 each)'],
            'recommendations': ['Select different groups or use more data.'],
        }

    # Determine outcome type
    series = df[metric_col]
    non_null = series.dropna()
    unique_vals = non_null.nunique() if len(non_null) > 0 else 0
    if unique_vals == 2:
        outcome_type = 'binary'
        binary_vals = non_null.unique().tolist()
    elif pd.api.types.is_numeric_dtype(series):
        outcome_type = 'continuous'
        binary_vals = None
    else:
        return {
            'valid': False, 'no_experiment': True,
            'message': 'Outcome must be numeric or binary.',
            'row_count': n_total, 'columns': _public_profile(profile),
            'cleaning_summary': cleaning_summary,
            'candidate_groups': [], 'candidate_metrics': [],
            'reasons': ['Outcome column type not supported.'],
            'recommendations': ['Select a numeric or 2-value column.'],
        }

    # Run test
    test_config = {'test_name': test_name, 'alternative': alternative, 'confidence_level': confidence_level}
    if outcome_type == 'binary':
        test_result = run_statistical_test(series[mask_a], series[mask_b], 'binary', binary_vals, test_config)
    else:
        test_result = run_statistical_test(series[mask_a].dropna(), series[mask_b].dropna(), 'continuous', None, test_config)

    if test_result is None:
        return {
            'valid': False, 'no_experiment': True,
            'message': 'Statistical test failed.',
            'row_count': n_total, 'columns': _public_profile(profile),
            'cleaning_summary': cleaning_summary,
            'candidate_groups': [], 'candidate_metrics': [],
            'reasons': ['Test could not be computed.'],
            'recommendations': ['Check group sizes and variance.'],
        }

    # Suitability Assessment (AFTER test execution, n_a/n_b defined)
    suitability = {
        'suitable': True,
        'message': 'The selected configuration is appropriate for A/B testing.',
        'reasons': [],
    }
    
    if n_a < 30 or n_b < 30:
        suitability['suitable'] = False
        suitability['message'] = 'Group sizes are small. Results may be less reliable.'
        suitability['reasons'].append(f'Group A: {n_a} obs (recommended ≥30)')
        suitability['reasons'].append(f'Group B: {n_b} obs (recommended ≥30)')
    
    if outcome_type == 'continuous' and abs(test_result.get('effect_size', 0)) < 0.2:
        suitability['reasons'].append('Effect size is small (< 0.2).')
    
    if metric_semantic == 'demographic':
        suitability['suitable'] = False
        suitability['message'] = 'Warning: Outcome appears to be a demographic/descriptive attribute.'
        suitability['reasons'].append(f'{metric_col} looks like a demographic variable (typically used for grouping, not as outcome).')
    
    if metric_semantic == 'intermediate_quantity':
        suitability['reasons'].append(f'{metric_col} appears to be an intermediate quantity.')
    
    if not suitability['suitable'] or suitability['reasons']:
        suitability['message'] += ' Consider the limitations when interpreting results.'

    g = {'column': group_col, 'kind': kind, 'label_a': label_a, 'label_b': label_b}
    m = {'column': metric_col, 'outcome_type': outcome_type}

    return {
        'row_count': n_total,
        'columns': _public_profile(profile),
        'metric': {'name': m['column'], 'type': outcome_type, 'description': _metric_phrase(m['column'])},
        'business_question': generate_business_question(g, m),
        'group_a': {'label': label_a, 'count': test_result['n_a'], 'mean': test_result['mean_a']},
        'group_b': {'label': label_b, 'count': test_result['n_b'], 'mean': test_result['mean_b']},
        'grouping_criterion': f'{label_a} vs {label_b}',
        **test_result,
        'normal_curves': build_normal_curves(test_result['mean_a'], test_result['std_a'], test_result['mean_b'], test_result['std_b']),
        'dataset_understanding': {'row_count': n_total, 'column_count': len(profile), 'columns': []},
        'cleaning_summary': cleaning_summary,
        'candidate_groups': [],
        'candidate_metrics': [],
        'selected_group': {'column': group_col, 'reason': 'User-selected for custom analysis.'},
        'selected_metric': {'column': metric_col, 'reason': 'User-selected for custom analysis.'},
        'group_formation': {
            'group_a': {'label': label_a, 'count': test_result['n_a'], 'criterion': label_a},
            'group_b': {'label': label_b, 'count': test_result['n_b'], 'criterion': label_b},
        },
        'hypothesis': _build_hypothesis(g, m),
        'test_selection_reasoning': _build_test_selection_reasoning(test_result),
        'interpretation': _build_interpretation(test_result),
        'business_recommendations': _build_recommendations(test_result, g, m),
        'business_insight': _build_business_insight(g, m, test_result),
        'suitability_assessment': suitability,
        'candidates': [],
        'valid': True,
        'no_experiment': False,
    }


# ── AI Recommendation Orchestration ───────────────────────────────────────────
def analyze_dataset(raw_path, ds_id):
    try:
        df = extract_and_load(raw_path, ds_id)
        df, cleaning_summary = clean_dataframe(df)
        if len(df) > MAX_ROWS_FOR_FULL_LOAD:
            df = df.sample(MAX_ROWS_FOR_FULL_LOAD, random_state=42)

        profile = profile_columns(df)
        metric_candidates = find_metric_candidates(df, profile)
        group_candidates = find_group_candidates(df, profile)

        if not metric_candidates:
            return _no_experiment_result(df, profile, cleaning_summary, group_candidates, metric_candidates)
        if not group_candidates:
            return _no_experiment_result(df, profile, cleaning_summary, group_candidates, metric_candidates)

        n_total = len(df)
        scored = []

        for g in group_candidates[:10]:
            mask_a, mask_b = g['mask_builder'](df)
            for m in metric_candidates[:15]:
                if g['column'] == m['column']:
                    continue
                group_profile = next((p for p in profile if p['name'] == g['column']), {})
                metric_profile = next((p for p in profile if p['name'] == m['column']), {})
                group_semantic = group_profile.get('_semantic_role', 'generic')
                metric_semantic = metric_profile.get('_semantic_role', 'generic')
                outcome_type = m.get('outcome_type', 'continuous')
                if outcome_type == 'binary':
                    series = df[m['column']]
                    sa = series[mask_a]
                    sb = series[mask_b]
                    test_result = run_statistical_test(sa, sb, 'binary', m.get('_binary_vals'))
                else:
                    series = df[m['column']]
                    group_a = series[mask_a].dropna()
                    group_b = series[mask_b].dropna()
                    test_result = run_statistical_test(group_a, group_b, 'continuous')
                if test_result is None:
                    continue
                exp_score = score_experiment(g, m, test_result, n_total, group_semantic, metric_semantic)
                scored.append({'group': g, 'metric': m, 'test_result': test_result, 'score': exp_score, 'business_question': generate_business_question(g, m)})

        if not scored:
            return _no_experiment_result(df, profile, cleaning_summary, group_candidates, metric_candidates, scored_empty=True)

        scored.sort(key=lambda x: x['score'], reverse=True)
        top5 = scored[:5]
        best = top5[0]
        
        scored.sort(key=lambda x: x['score'], reverse=True)
        top5 = scored[:5]
        best = top5[0]
        
        # ── Relative confidence measure (RELAXED) ────────────────────────
        max_possible_score = 100.0
        confidence_ratio = best['score'] / max_possible_score
        
        # Check if we have multiple good alternatives
        if len(top5) > 1:
            alternative_ratio = best['score'] / max(top5[-1]['score'], 1)
            # If top5 are all similar (ratio < 1.2), that's OK if absolute score is decent
            if alternative_ratio < 1.20:
                # Multiple good experiments exist → still recommend the best
                if best['score'] >= 35:
                    pass  # Accept: multiple valid experiments
                else:
                    # All experiments are weak
                    return _no_experiment_result(df, profile, cleaning_summary, group_candidates, metric_candidates, scored_empty=False)
            else:
                # Clear winner
                if confidence_ratio < 0.35:
                    return _no_experiment_result(df, profile, cleaning_summary, group_candidates, metric_candidates, scored_empty=False)
        else:
            # Only one experiment found
            if confidence_ratio < 0.35:
                return _no_experiment_result(df, profile, cleaning_summary, group_candidates, metric_candidates, scored_empty=False)
        # ──────────────────────────────────────────────────────────────────
        
        tr = best['test_result']
        g, m = best['group'], best['metric']
        tr = best['test_result']
        g, m = best['group'], best['metric']

        curves = build_normal_curves(tr['mean_a'], tr['std_a'], tr['mean_b'], tr['std_b'])
        hypothesis = _build_hypothesis(g, m)

        dataset_understanding_columns = [{'name': p['name'], 'dtype': p['dtype'], 'unique': p['unique'], 'null_pct': p['null_pct'], 'role': _column_role(p['name'], g['column'], m['column'], p), 'reason': ('Selected as grouping dimension' if p['name'] == g['column'] else 'Selected as business outcome' if p['name'] == m['column'] else 'Excluded — identifier or reference code' if p.get('_structural_role') == 'identifier' else 'Excluded — coordinate or location' if p.get('_structural_role') == 'coordinate' else 'Excluded — looks like an identifier' if p['is_id_like'] else 'Considered but not selected')} for p in profile]
        candidate_groups = [{'column': c['column'], 'category_type': c.get('category_type', c['kind']), 'missing_pct': c.get('missing_pct', 0), 'balance_ratio': c['balance_score']} for c in group_candidates[:10]]
        candidate_metrics = [{'column': c['column'], 'value_type': c.get('value_type', 'numeric'), 'missing_pct': c.get('missing_pct', 0), 'variance': c.get('variance', 0)} for c in metric_candidates[:10]]
        outcome_type = tr.get('outcome_type', 'continuous')
        group_reason = f"This column was chosen as the grouping variable because it splits the data into two well-balanced, comparable groups ({g['kind'].replace('_', ' ')})."
        metric_reason = f"This column was chosen as the outcome metric because it is a numeric measure where comparison between groups is meaningful (business score {m['business_score']}/10, {round(m['completeness'] * 100)}% complete)."

        return {
            'row_count': n_total,
            'columns': _public_profile(profile),
            'metric': {'name': m['column'], 'type': outcome_type, 'description': _metric_phrase(m['column'])},
            'business_question': best['business_question'],
            'group_a': {'label': g['label_a'], 'count': tr['n_a'], 'mean': tr['mean_a']},
            'group_b': {'label': g['label_b'], 'count': tr['n_b'], 'mean': tr['mean_b']},
            'grouping_criterion': f"{g['column']}: {g['label_a']} vs {g['label_b']}",
            **tr,
            'normal_curves': curves,
            'dataset_understanding': {'row_count': n_total, 'column_count': len(profile), 'columns': dataset_understanding_columns},
            'cleaning_summary': cleaning_summary,
            'candidate_groups': candidate_groups,
            'candidate_metrics': candidate_metrics,
            'selected_group': {'column': g['column'], 'reason': group_reason},
            'selected_metric': {'column': m['column'], 'reason': metric_reason},
            'group_formation': {'group_a': {'label': g['label_a'], 'count': tr['n_a'], 'criterion': g['label_a']}, 'group_b': {'label': g['label_b'], 'count': tr['n_b'], 'criterion': g['label_b']}},
            'hypothesis': hypothesis,
            'test_selection_reasoning': _build_test_selection_reasoning(tr),
            'interpretation': _build_interpretation(tr),
            'business_recommendations': _build_recommendations(tr, g, m),
            'business_insight': _build_business_insight(g, m, tr),
            'candidates': [{'rank': i + 1, 'score': c['score'], 'group_column': c['group']['column'], 'metric_column': c['metric']['column'], 'business_question': c['business_question'], 'p_value': c['test_result']['p_value'], 'significant': c['test_result']['significant'], 'test_name': c['test_result']['test_name']} for i, c in enumerate(top5)],
            'valid': True,
            'no_experiment': False,
        }

    except Exception as e:
        return {
            'valid': False, 'no_experiment': True,
            'message': 'The dataset could not be fully analyzed.',
            'row_count': 0, 'columns': [],
            'cleaning_summary': {'rows_before': 0, 'duplicates_removed': 0, 'fully_null_columns_dropped': 0, 'dtype_conversions_detected': 0, 'rows_after': 0},
            'candidate_groups': [], 'candidate_metrics': [],
            'reasons': [str(e)],
            'recommendations': ['Check the file for formatting issues and try re-uploading.'],
        }