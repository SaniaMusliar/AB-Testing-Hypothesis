import pandas as pd
import numpy as np
from scipy import stats
import os

DATA_PATH = os.path.join(os.path.dirname(__file__), '..', 'data')

def calculate_basket_size(order_products_df):
    """Calculate number of products per order."""
    return order_products_df.groupby('order_id')['product_id'].count().reset_index(name='basket_size')

def perform_welch_ttest(group_a, group_b):
    """Perform Welch's independent two-sample t-test."""
    t_stat, p_value = stats.ttest_ind(group_a, group_b, equal_var=False, alternative='less')
    return t_stat, p_value

def get_instacart_analysis():
    """Load and return basic Instacart dataset info."""
    orders = pd.read_csv(os.path.join(DATA_PATH, 'instacart_orders.csv'))
    products = pd.read_csv(os.path.join(DATA_PATH, 'instacart_order_products.csv'))
    return {
        'total_orders': len(orders),
        'total_products': len(products),
        'total_users': orders['user_id'].nunique(),
        'columns_orders': list(orders.columns),
        'columns_products': list(products.columns),
    }

def run_instacart_ab_test():
    """Run A/B test on Instacart basket size."""
    orders = pd.read_csv(os.path.join(DATA_PATH, 'instacart_orders.csv'))
    op_train = pd.read_csv(os.path.join(DATA_PATH, 'instacart_order_products.csv'))

    basket = calculate_basket_size(op_train)
    merged = orders.merge(basket, on='order_id')

    group_a = merged[merged['order_number'] == 1]['basket_size'].values
    group_b = merged[merged['order_number'] > 1]['basket_size'].values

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

    basket_bins_a = np.histogram(np.clip(group_a, 0, 40), bins=20)
    basket_bins_b = np.histogram(np.clip(group_b, 0, 40), bins=20)

    return {
        'group_a': {'label': 'First-Time Customers (order_number = 1)', 'count': n_a, 'mean': mean_a, 'std': round(std_a, 4)},
        'group_b': {'label': 'Repeat Customers (order_number > 1)', 'count': n_b, 'mean': mean_b, 'std': round(std_b, 4)},
        'difference': round(mean_b - mean_a, 4),
        'confidence_interval': [ci_low, ci_high],
        'effect_size': cohen_d,
        't_statistic': round(float(t_stat), 4),
        'p_value': round(float(p_value), 6),
        'decision': 'Reject H₀' if p_value < 0.05 else 'Fail to Reject H₀',
        'significant': bool(p_value < 0.05),
        'basket_distribution_a': {'values': basket_bins_a[1][:-1].tolist(), 'counts': basket_bins_a[0].tolist()},
        'basket_distribution_b': {'values': basket_bins_b[1][:-1].tolist(), 'counts': basket_bins_b[0].tolist()},
        'boxplot': {
            'group_a': {'min': float(np.percentile(group_a, 0)), 'q1': float(np.percentile(group_a, 25)), 'median': float(np.percentile(group_a, 50)), 'q3': float(np.percentile(group_a, 75)), 'max': float(min(np.percentile(group_a, 100), 50))},
            'group_b': {'min': float(np.percentile(group_b, 0)), 'q1': float(np.percentile(group_b, 25)), 'median': float(np.percentile(group_b, 50)), 'q3': float(np.percentile(group_b, 75)), 'max': float(min(np.percentile(group_b, 100), 50))}
        }
    }