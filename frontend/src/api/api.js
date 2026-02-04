import axios from "axios";

const api = axios.create({
    // baseURL: 'http://localhost:3000',


    baseURL: 'https://mu5kqizb16.execute-api.ap-south-1.amazonaws.com/dev',

    headers: {
        'Content-Type': 'application/json',
    },
});

api.interceptors.request.use((config) => {
    const token = localStorage.getItem("token");
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

export default api;