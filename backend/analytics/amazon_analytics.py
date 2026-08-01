import pandas as pd
import numpy as np
from scipy import stats
import os

DATA_PATH = os.path.join(os.path.dirname(__file__), '..', 'data')

def calculate_helpfulness_ratio(numerator, denominator):
    """Safely calculate helpfulness ratio, handling divide-by-zero."""
    if denominator == 0:
        return np.nan
    return numerator / denominator

def perform_welch_ttest(group_a, group_b):
    """Perform Welch's independent two-sample t-test."""
    t_stat, p_value = stats.ttest_ind(group_a, group_b, equal_var=False, alternative='less')
    return t_stat, p_value

def get_amazon_analysis():
    """Load and return basic Amazon dataset info."""
    try:
        path = os.path.join(DATA_PATH, 'amazon_reviews.csv')

        df = pd.read_csv(path, nrows=50000)

        df['HelpfulnessRatio'] = df.apply(
            lambda r: calculate_helpfulness_ratio(
                r['HelpfulnessNumerator'],
                r['HelpfulnessDenominator']
            ),
            axis=1
        )

        df = df.dropna(subset=['HelpfulnessRatio'])

        total = len(df)
        score_dist = df['Score'].value_counts().sort_index().to_dict()
        avg_ratio = round(df['HelpfulnessRatio'].mean(), 4)

        return {
            'total_records': total,
            'score_distribution': score_dist,
            'avg_helpfulness_ratio': avg_ratio,
            'columns': list(df.columns),
            'sample_data': df[
                ['Score', 'HelpfulnessNumerator', 'HelpfulnessDenominator', 'HelpfulnessRatio']
            ].head(5).to_dict(orient='records')
        }

    except Exception as e:
        return {"error": str(e)}


def run_amazon_ab_test():
    """Run A/B test on Amazon Fine Food Reviews."""
    try:
        path = os.path.join(DATA_PATH, 'amazon_reviews.csv')
        df = pd.read_csv(path, nrows=50000)

        df['HelpfulnessRatio'] = df.apply(
            lambda r: calculate_helpfulness_ratio(
                r['HelpfulnessNumerator'],
                r['HelpfulnessDenominator']
            ),
            axis=1
        )

        df = df.dropna(subset=['HelpfulnessRatio'])
        df = df[df['HelpfulnessDenominator'] > 0]
        df = df[df['HelpfulnessNumerator'] <= df['HelpfulnessDenominator']]

        group_a = df[df['Score'] <= 3]['HelpfulnessRatio'].values
        group_b = df[df['Score'] >= 4]['HelpfulnessRatio'].values

        t_stat, p_value = perform_welch_ttest(group_a, group_b)

        mean_a = round(float(np.mean(group_a)), 4)
        mean_b = round(float(np.mean(group_b)), 4)
        std_a = float(np.std(group_a))
        std_b = float(np.std(group_b))
        n_a = len(group_a)
        n_b = len(group_b)

        se = np.sqrt((std_a**2 / n_a) + (std_b**2 / n_b))
        ci_low = round((mean_b - mean_a) - 1.96 * se, 4)
        ci_high = round((mean_b - mean_a) + 1.96 * se, 4)

        pooled_std = np.sqrt((std_a**2 + std_b**2) / 2)
        cohen_d = round((mean_b - mean_a) / pooled_std, 4) if pooled_std > 0 else 0

        ratio_bins_a = np.histogram(group_a[:2000], bins=20)
        ratio_bins_b = np.histogram(group_b[:2000], bins=20)

        score_dist = {}
        for s in range(1, 6):
            score_dist[str(s)] = int((df['Score'] == s).sum())

        return {
            'group_a': {
                'label': 'Low/Neutral Reviews (Score ≤ 3)',
                'count': n_a,
                'mean': mean_a,
                'std': round(std_a, 4)
            },
            'group_b': {
                'label': 'Positive Reviews (Score ≥ 4)',
                'count': n_b,
                'mean': mean_b,
                'std': round(std_b, 4)
            },
            'difference': round(mean_b - mean_a, 4),
            'confidence_interval': [ci_low, ci_high],
            'effect_size': cohen_d,
            't_statistic': round(float(t_stat), 4),
            'p_value': round(float(p_value), 6),
            'decision': 'Reject H₀' if p_value < 0.05 else 'Fail to Reject H₀',
            'significant': bool(p_value < 0.05),
            'score_distribution': score_dist,
            'ratio_distribution_a': {
                'values': [round(x, 3) for x in ratio_bins_a[1][:-1].tolist()],
                'counts': ratio_bins_a[0].tolist()
            },
            'ratio_distribution_b': {
                'values': [round(x, 3) for x in ratio_bins_b[1][:-1].tolist()],
                'counts': ratio_bins_b[0].tolist()
            },
            'boxplot': {
                'group_a': {
                    'min': round(float(np.percentile(group_a, 0)), 4),
                    'q1': round(float(np.percentile(group_a, 25)), 4),
                    'median': round(float(np.percentile(group_a, 50)), 4),
                    'q3': round(float(np.percentile(group_a, 75)), 4),
                    'max': round(float(np.percentile(group_a, 100)), 4)
                },
                'group_b': {
                    'min': round(float(np.percentile(group_b, 0)), 4),
                    'q1': round(float(np.percentile(group_b, 25)), 4),
                    'median': round(float(np.percentile(group_b, 50)), 4),
                    'q3': round(float(np.percentile(group_b, 75)), 4),
                    'max': round(float(np.percentile(group_b, 100)), 4)
                }
            }
        }

    except Exception as e:
        return {"error": str(e)}