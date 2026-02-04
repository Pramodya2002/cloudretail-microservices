const axios = require('axios');
const CircuitBreaker = require('opossum');

const breakerOptions = {
    timeout: 5000,
    errorThresholdPercentage: 50,
    resetTimeout: 30000,
    rollingCountTimeout: 10000,
    rollingCountBuckets: 10,
    name: 'service-breaker'
};

const breakers = {};

function createBreaker(name, url) {
    if (!breakers[name]) {
        const breaker = new CircuitBreaker(
            async (config) => {
                return axios(config);
            },
            breakerOptions
        );

        breaker.on('open', () => console.log(`Circuit breaker OPEN for ${name}`));
        breaker.on('close', () => console.log(`Circuit breaker CLOSED for ${name}`));
        breaker.on('halfOpen', () => console.log(`Circuit breaker HALF-OPEN for ${name}`));

        breaker.fallback(() => {
            throw new Error(`Fallback: ${name} circuit open - request rejected fast`);
        });

        breakers[name] = breaker;
    }
    return breakers[name];
}

async function resilientRequest(method, url, data = null, headers = {}) {
    let serviceName;
    try {
        serviceName = new URL(url).hostname || 'unknown';
    } catch {
        serviceName = url.split('/')[2] || 'unknown';
    }

    const breaker = createBreaker(serviceName, url);

    try {
        const response = await breaker.fire(async () => {
            try {
                const res = await axios({
                    method,
                    url,
                    data,
                    headers: { ...headers, 'Content-Type': 'application/json' },
                    timeout: 5000,
                });
                return res;
            } catch (axiosErr) {
                throw axiosErr;
            }
        });

        return response.data;
    } catch (err) {
        if (breaker.opened || err.message?.includes('circuit open')) {
            console.warn(`Circuit breaker open for ${serviceName} – fast fail`);
            throw new Error(`Service ${serviceName} unavailable (circuit open)`);
        }

        console.error(`Request failed for ${serviceName}: ${err.message}`);
        if (err.code) console.error(`Error code: ${err.code}`);

        throw err;
    }
}

module.exports = resilientRequest;