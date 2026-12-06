import http from 'k6/http';
import { check, group } from 'k6';

const BASE_URL = 'https://quickpizza.grafana.com';
const JSON_HEADERS = { 'Content-Type': 'application/json' };

export const options = { vus: 1, iterations: 1 };

export default function () {
  let token;
  let pizzaId;

  group('01_Login', () => {
    const res = http.post(
      `${BASE_URL}/api/users/token/login`,
      JSON.stringify({ username: 'default', password: '12345678' }),
      { headers: JSON_HEADERS },
    );
    token = res.json('token'); // <-- extract dynamic value
    check(token, { 'got token': (t) => !!t });
  });

  const auth = { headers: { ...JSON_HEADERS, Authorization: `Token ${token}` } };

  group('02_Get_Pizza', () => {
    const res = http.post(
      `${BASE_URL}/api/pizza`,
      JSON.stringify({
        maxCaloriesPerSlice: 1000,
        mustBeVegetarian: false,
        excludedIngredients: [],
        excludedTools: [],
        maxNumberOfToppings: 5,
        minNumberOfToppings: 2,
      }),
      auth,
    );
    pizzaId = res.json('pizza.id'); // <-- extract id from response
    console.log(`Recommended pizza: ${res.json('pizza.name')} (id ${pizzaId})`);
    check(res, { 'pizza 200': (r) => r.status === 200 });
  });

  group('03_Read_Ratings', () => {
    const res = http.get(`${BASE_URL}/api/ratings`, auth); // <-- reuse token
    check(res, { 'ratings 200': (r) => r.status === 200 });
  });
}
