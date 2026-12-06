import http from 'k6/http';

export const options = {
  scenarios: {
    fixed_rate: {
      executor: 'constant-arrival-rate',
      rate: 5,             // 5 iterations...
      timeUnit: '1s',      // ...per second
      duration: '30s',
      preAllocatedVUs: 5,  // VUs ready at start
      maxVUs: 10,          // k6 may add more if responses are slow
    },
  },
};

export default function () {
  http.get('https://quickpizza.grafana.com/api/names');
}
