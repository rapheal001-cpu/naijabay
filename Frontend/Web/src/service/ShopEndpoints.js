import { axiosInstance } from './axiosInstance.js';


const clean = (params = {}) => {
    const query = {};
    Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '' && value !== false) {
            query[key] = value;
        }
    });
    return query;
};



export const fetchCartFn = async () => {
    const { data } = await axiosInstance.get('/orders/cart/');
    return data;
};

export const addToCartFn = async ({ productId, quantity = 1 }) => {
    const { data } = await axiosInstance.post('/orders/cart/items/', {
        product_id: productId,
        quantity,
    });
    return data;
};

export const updateCartItemFn = async ({ productId, quantity }) => {
    const { data } = await axiosInstance.patch(`/orders/cart/items/${productId}/`, { quantity });
    return data;
};

export const removeCartItemFn = async (productId) => {
    const { data } = await axiosInstance.delete(`/orders/cart/items/${productId}/`);
    return data;
};

export const clearCartFn = async () => {
    const { data } = await axiosInstance.delete('/orders/cart/');
    return data;
};



export const checkoutFn = async (payload) => {
    const { data } = await axiosInstance.post('/orders/checkout/', payload);
    return data;
};

export const fetchOrdersFn = async (params = {}) => {
    const { data } = await axiosInstance.get('/orders/', { params: clean(params) });
    return data;
};

export const fetchOrderFn = async (reference) => {
    const { data } = await axiosInstance.get(`/orders/${reference}/`);
    return data;
};

export const cancelOrderFn = async (reference) => {
    const { data } = await axiosInstance.post(`/orders/${reference}/cancel/`);
    return data;
};

export const fetchSalesFn = async (params = {}) => {
    const { data } = await axiosInstance.get('/orders/sales/', { params: clean(params) });
    return data;
};

export const updateSaleStatusFn = async ({ itemId, status }) => {
    const { data } = await axiosInstance.post(`/orders/sales/${itemId}/status/`, { status });
    return data;
};



export const initializeOrderPaymentFn = async (orderReference) => {
    const { data } = await axiosInstance.post(`/payments/orders/${orderReference}/initialize/`);
    return data;
};

export const verifyPaymentFn = async (reference) => {
    const { data } = await axiosInstance.get(`/payments/verify/${encodeURIComponent(reference)}/`);
    return data;
};

export const fetchBoostPlansFn = async () => {
    const { data } = await axiosInstance.get('/payments/boost/plans/');
    return data;
};

export const initializeBoostFn = async ({ productId, planId }) => {
    const { data } = await axiosInstance.post('/payments/boost/initialize/', {
        product_id: productId,
        plan_id: planId,
    });
    return data;
};

export const fetchMyBoostsFn = async (params = {}) => {
    const { data } = await axiosInstance.get('/payments/boost/my/', { params: clean(params) });
    return data;
};
