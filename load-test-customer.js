import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
    stages: [
        { duration: '30s', target: 5 },
        { duration: '1m', target: 10 },
        { duration: '30s', target: 15 },
        { duration: '30s', target: 0 },
    ],

    thresholds: {
        http_req_duration: ['p(95)<1200'],
        'http_req_failed{tag:name:order_create}': ['rate<0.9'],
        'http_req_failed{tag:name:products}': ['rate<0.1'],
    },

};

const BASE_URL = 'https://creationary-liv-untribally.ngrok-free.dev';

export default function () {
    const token =
        'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6MiwidXNlcm5hbWUiOiJjdXN0b21lciIsInJvbGUiOiJVU0VSIiwiaWF0IjoxNzcwMTI5NjQxLCJleHAiOjE3NzAxMzMyNDF9.DOEnznrdFkreDatKkCiwo2d8b8JIBWJZF-W65KvabCE';

    const headers = {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
    };

    /* GET /products */
    const productsRes = http.get(`${BASE_URL}/products`, { headers });
    check(productsRes, {
        'products 200': (r) => r.status === 200,
    });

    /* GET /my-orders */
    const ordersRes = http.get(`${BASE_URL}/my-orders`, { headers });
    check(ordersRes, {
        'my-orders 200 or 204': (r) => r.status === 200 || r.status === 204,
    });

    if (Math.random() < 0.1) {
        const payload = JSON.stringify({
            items: [
                {
                    product: 'SPRITE',
                    quantity: 1,
                    price: 250,
                },
            ],
        });

        const createRes = http.post(
            `${BASE_URL}/orders`,
            payload,
            {
                headers,
                tags: { name: 'order_create' },
            }
        );

        check(createRes, {
            'order handled (success or expected failure)': (r) =>
                [201, 400, 409, 500].includes(r.status),
        });
    }

    sleep(Math.random() * 2 + 1);
}