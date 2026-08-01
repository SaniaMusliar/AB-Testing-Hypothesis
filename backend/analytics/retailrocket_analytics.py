import pandas as pd
import numpy as np
from statsmodels.stats.proportion import proportions_ztest
import os

DATA_PATH = os.path.join(os.path.dirname(__file__), '..', 'data')

def calculate_conversion_rate(purchased_users, total_users):
    """Calculate conversion rate."""
    if total_users == 0:
        return 0.0
    return purchased_users / total_users

def perform_proportion_ztest(count_a, n_a, count_b, n_b):
    """Perform two-proportion Z-test."""
    counts = np.array([count_a, count_b])
    nobs = np.array([n_a, n_b])
    z_stat, p_value = proportions_ztest(counts, nobs, alternative='smaller')
    return z_stat, p_value

def get_retailrocket_analysis():
    """Load and return basic RetailRocket dataset info."""
    events = pd.read_csv(os.path.join(DATA_PATH, 'retailrocket_events.csv'))
    return {
        'total_events': len(events),
        'total_visitors': events['visitorid'].nunique(),
        'event_types': events['event'].value_counts().to_dict(),
        'columns': list(events.columns),
    }

def run_retailrocket_ab_test():
    """Run A/B test on RetailRocket conversion rates."""
    events = pd.read_csv(os.path.join(DATA_PATH, 'retailrocket_events.csv'))

    views = events[events['event'] == 'view']
    view_counts = views.groupby(['visitorid', 'itemid']).size().reset_index(name='view_count')

    single_viewers = view_counts[view_counts['view_count'] == 1]['visitorid'].unique()
    multi_viewers = view_counts[view_counts['view_count'] > 1]['visitorid'].unique()
    multi_viewers = np.setdiff1d(multi_viewers, single_viewers)

    buyers = events[events['event'] == 'transaction']['visitorid'].unique()

    n_a = len(single_viewers)
    n_b = len(multi_viewers)
    bought_a = len(np.intersect1d(single_viewers, buyers))
    bought_b = len(np.intersect1d(multi_viewers, buyers))

    conv_a = round(calculate_conversion_rate(bought_a, n_a), 6)
    conv_b = round(calculate_conversion_rate(bought_b, n_b), 6)
    lift = round((conv_b - conv_a) / conv_a * 100, 2) if conv_a > 0 else 0

    z_stat, p_value = perform_proportion_ztest(bought_a, n_a, bought_b, n_b)

    se = np.sqrt(conv_a * (1 - conv_a) / n_a + conv_b * (1 - conv_b) / n_b)
    ci_low = round((conv_b - conv_a) - 1.96 * se, 6)
    ci_high = round((conv_b - conv_a) + 1.96 * se, 6)

    event_dist = events['event'].value_counts().to_dict()

    total_visitors = events['visitorid'].nunique()
    viewers_count = views['visitorid'].nunique()
    repeat_viewers = len(view_counts[view_counts['view_count'] > 1]['visitorid'].unique())
    purchasers = len(buyers)

    return {
        'group_a': {'label': 'Single View Users', 'count': n_a, 'conversions': bought_a, 'rate': conv_a},
        'group_b': {'label': 'Multiple View Users', 'count': n_b, 'conversions': bought_b, 'rate': conv_b},
        'lift_percent': lift,
        'confidence_interval': [ci_low, ci_high],
        'z_statistic': round(float(z_stat), 4),
        'p_value': round(float(p_value), 6),
        'decision': 'Reject H₀' if p_value < 0.05 else 'Fail to Reject H₀',
        'significant': bool(p_value < 0.05),
        'event_distribution': event_dist,
        'funnel': {
            'total_visitors': total_visitors,
            'viewers': viewers_count,
            'repeat_viewers': repeat_viewers,
            'purchasers': purchasers
        }
    }