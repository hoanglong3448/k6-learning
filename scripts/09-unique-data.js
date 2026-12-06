import { SharedArray } from 'k6/data';
import exec from 'k6/execution';

const items = new SharedArray('items', () => [
  'row-1', 'row-2', 'row-3', 'row-4', 'row-5', 'row-6',
]);

export const options = {
  scenarios: {
    unique: {
      executor: 'shared-iterations',
      vus: 3,
      iterations: items.length, // one iteration per data row
    },
  },
};

export default function () {
  // iterationInTest is unique across ALL VUs: 0, 1, 2, ...
  const row = items[exec.scenario.iterationInTest];
  console.log(`VU ${exec.vu.idInTest} uses ${row}`);
}
