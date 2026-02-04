import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
    stages: [
        { duration: '30s', target: 2 },
        { duration: '1m', target: 5 },
        { duration: '30s', target: 10 },
        { duration: '30s', target: 0 },
    ],
    thresholds: {
        http_req_duration: ['p(95)<800'],
        http_req_failed: ['rate<0.2'],
    },
};

export default function () {
    const token = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6MSwidXNlcm5hbWUiOiJhZG1pbiIsInJvbGUiOiJBRE1JTiIsImlhdCI6MTc3MDEyMjYyMCwiZXhwIjoxNzcwMTI2MjIwfQ.wAxqD9fk70QPG8U4SngWf_STpzT7wLJDXvC-g8CB8SE';

    const headers = {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
    };

    const BASE_URL = 'https://creationary-liv-untribally.ngrok-free.dev';

    // GET /inventory/products
    let res1 = http.get(`${BASE_URL}/inventory/products`, { headers });
    check(res1, { 'inventory/products status 200': (r) => r.status === 200 });

    // GET /orders (all orders)
    let res2 = http.get(`${BASE_URL}/orders`, { headers });
    check(res2, { 'orders list status 200': (r) => r.status === 200 });

    // POST /inventory/update 
    // let payload = JSON.stringify({
    //     id: 1,
    //     quantity: 5,
    //     type: "add"
    // });
    // let res3 = http.post(`${BASE_URL}/inventory/update`, payload, { headers }); 
    // check(res3, { 'inventory update status 200': (r) => r.status === 200 });

    sleep(Math.random() * 2 + 1);
}
