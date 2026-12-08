import api from '../api';

// GET all items
export const getItems = () => api.get('/items');

// CREATE item
export const createItem = (itemData) => api.post('/items', itemData);

// UPDATE item
export const updateItem = (id, itemData) => api.put(`/items/${id}`, itemData);

// DELETE item
export const deleteItem = (id) => api.delete(`/items/${id}`);