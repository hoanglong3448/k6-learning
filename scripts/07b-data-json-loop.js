// Lesson 12: JSON file shaped as { "users": [...] }, read single rows and loop over all of them
import { SharedArray } from 'k6/data';

// Without SharedArray every VU would run this function and keep its own copy of the file
const data = new SharedArray('some data name', function () {
  return JSON.parse(open('../data/users-object.json')).users;
});

export default function () {
  console.log(data[0].username);
  console.log(data[0].password);

  console.log(data[1].username);
  console.log(data[1].password);

  for (const user of data) {
    console.log(JSON.stringify(user));
  }
}
