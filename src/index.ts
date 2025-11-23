// 1.
function getFirstWord(a: string): number {
  const firstWord = a.split(/ +/)[0];
  return firstWord?.length || 0;
} 

// 2.
interface User {
  name: string;
  surname: string;
}

interface UserNamings {
  fullname: string;
  initials: string;
}

function getUserNamings(a: User): UserNamings {
  return {
    fullname: a.name + " " + a.surname,
    initials: a.name[0] + "." + a.surname[0]
  };
}

// 3.
// <https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/Optional_chaining>

interface Product {
  name: string;
}

interface ProductsContainer {
  products?: Product[];
}

function getAllProductNames(a: ProductsContainer): string[] {
  return a?.products?.map(prod => prod?.name).filter((name): name is string => name !== undefined) || [];
}

// 4.1 
// easy way is using 'as' keyword
// hard way is ?...
interface PetBase {
  name: () => string;
}

function hey<T extends PetBase>(a: T): string {
  return "hey! i'm " + a.name();
}

hey({ name: () => "roma", cuteness: 100 });
hey({ name: () => "vasya", coolness: 100 });

// 4.2 
abstract class Pet {
  constructor(protected nameValue: string) {}
  name(): string {
    return this.nameValue;
  }
}

class Cat extends Pet {
  constructor(name: string, private cuteness: boolean) {
    super(name);
  }
}

class Dog extends Pet {
  constructor(name: string, private coolness: number) {
    super(name);
  }
}

function hey2(abstractPet: Pet): string {
  return "hey! i'm " + abstractPet.name();
}

let a = new Cat("myavchik", true);
let b = new Dog("gavchik", 333);
hey2(a);
hey2(b);

// 4.3 
interface CatPet {
  name: () => string;
  type: "cat";
  cuteness: number;
}

interface DogPet {
  name: () => string;
  type: "dog";
  coolness: number;
}

type PetUnion = CatPet | DogPet;

function hey3(a: PetUnion): string {
  return "hey! i'm " + a.name()
    + (a.type === "cat" ? ("cuteness: " + a.cuteness) : ("coolness: " + a.coolness));
}

hey3({ name: () => "roma", type: "cat", cuteness: 100 });
hey3({ name: () => "vasya", type: "dog", coolness: 100 });

// 5.
function stringEntries(a: Record<string, any>): string[] {
  return Array.isArray(a) ? a : Object.keys(a);
}

// 6. 
async function world(a: number): Promise<string> {
  return "*".repeat(a);
}

const hello = async (): Promise<string> => {
  return await world(10);
};

hello().then(r => console.log(r)).catch(e => console.log("fail"));

// ============================================
// HTTP Requests Tasks
// ============================================

// Task 1: Використати fetch для отримання IP та вивести на екран
async function task1(): Promise<void> {
  try {
    const response = await fetch("https://api.ipify.org?format=json");
    const data = await response.json() as { ip: string };
    console.log("Task 1 - Your IP:", data.ip);
  } catch (error) {
    console.error("Task 1 - Error:", error);
    // Альтернативний API якщо основний не працює
    try {
      const altResponse = await fetch("https://api.ip.sb/ip?format=json");
      const altData = await altResponse.json() as { ip: string };
      console.log("Task 1 - Your IP (alternative):", altData.ip);
    } catch (altError) {
      console.error("Task 1 - Alternative API also failed:", altError);
    }
  }
}

// Task 2: Функція, яка повертає ваш IP
async function getMyIP(): Promise<string> {
  try {
    const response = await fetch("https://api.ipify.org?format=json");
    const data = await response.json() as { ip: string };
    return data.ip;
  } catch (error) {
    // Альтернативний API
    const altResponse = await fetch("https://api.ip.sb/ip?format=json");
    const altData = await altResponse.json() as { ip: string };
    return altData.ip;
  }
}

// Task 3: Функція, яка повертає три імені (паралельно з Promise.all)
// Використовуємо randomuser.me замість random-data-api.com (який не працює)
async function getThreeNamesWithPromiseAll(): Promise<string[]> {
  const urls = [
    "https://randomuser.me/api/",
    "https://randomuser.me/api/",
    "https://randomuser.me/api/"
  ];

  const responses = await Promise.all(
    urls.map(url => fetch(url))
  );

  const dataArray = await Promise.all(
    responses.map(response => response.json() as Promise<{ results: Array<{ name: { first: string; last: string } }> }>)
  );

  return dataArray.map(data => `${data.results[0]?.name.first} ${data.results[0]?.name.last}` || "Unknown");
}

// Task 4: Функція, яка повертає три імені без Promise.all (послідовно)
// Використовуємо randomuser.me замість random-data-api.com (який не працює)
async function getThreeNamesSequentially(): Promise<string[]> {
  const names: string[] = [];

  for (let i = 0; i < 3; i++) {
    const response = await fetch("https://randomuser.me/api/");
    const data = await response.json() as { results: Array<{ name: { first: string; last: string } }> };
    const fullName = `${data.results[0]?.name.first} ${data.results[0]?.name.last}` || "Unknown";
    names.push(fullName);
  }

  return names;
}

// Task 5: Функція, яка повертає три імені тільки з промісами (без async/await, без Promise.all)
// Використовуємо randomuser.me замість random-data-api.com (який не працює)
function getThreeNamesWithPromises(): Promise<string[]> {
  return fetch("https://randomuser.me/api/")
    .then(response => response.json() as Promise<{ results: Array<{ name: { first: string; last: string } }> }>)
    .then(data => {
      const firstName = `${data.results[0]?.name.first} ${data.results[0]?.name.last}` || "Unknown";
      return fetch("https://randomuser.me/api/")
        .then(response => response.json() as Promise<{ results: Array<{ name: { first: string; last: string } }> }>)
        .then(data => {
          const secondName = `${data.results[0]?.name.first} ${data.results[0]?.name.last}` || "Unknown";
          return fetch("https://randomuser.me/api/")
            .then(response => response.json() as Promise<{ results: Array<{ name: { first: string; last: string } }> }>)
            .then(data => {
              const thirdName = `${data.results[0]?.name.first} ${data.results[0]?.name.last}` || "Unknown";
              return [firstName, secondName, thirdName];
            });
        });
    });
}

// Task 6: Отримати користувача-жінку без async/await (мінімальна кількість запитів)
function getFemaleUserWithoutAsync(): Promise<{ name: { first: string; last: string }; gender: string }> {
  return fetch("https://randomuser.me/api/")
    .then(response => response.json() as Promise<{ results: Array<{ name: { first: string; last: string }; gender: string }> }>)
    .then(data => {
      const user = data.results[0];
      if (user?.gender === "female") {
        return user;
      }
      // Якщо не жінка, робимо ще один запит
      return fetch("https://randomuser.me/api/")
        .then(response => response.json() as Promise<{ results: Array<{ name: { first: string; last: string }; gender: string }> }>)
        .then(data => {
          const user = data.results[0];
          if (user?.gender === "female") {
            return user;
          }
          // Продовжуємо до знаходження жінки (рекурсивно)
          return getFemaleUserWithoutAsync();
        });
    });
}

// Task 7: Отримати користувача-жінку з async/await (мінімальна кількість запитів)
async function getFemaleUserWithAsync(): Promise<{ name: { first: string; last: string }; gender: string }> {
  while (true) {
    const response = await fetch("https://randomuser.me/api/");
    const data = await response.json() as { results: Array<{ name: { first: string; last: string }; gender: string }> };
    const user = data.results[0];
    if (user?.gender === "female") {
      return user;
    }
  }
}

// Task 8: Функція №1 приймає коллбек з IP, функція №2 може бути await-нута
function function1WithCallback(callback: (ip: string) => void): void {
  fetch("https://api.ipify.org?format=json")
    .then(response => response.json() as Promise<{ ip: string }>)
    .then(data => callback(data.ip))
    .catch(error => {
      // Альтернативний API
      fetch("https://api.ip.sb/ip?format=json")
        .then(response => response.json() as Promise<{ ip: string }>)
        .then(data => callback(data.ip))
        .catch(err => console.error("Error getting IP:", err));
    });
}

function function2Awaitable(): Promise<string> {
  return new Promise((resolve, reject) => {
    function1WithCallback((ip: string) => {
      resolve(ip);
    });
  });
}

// Task 9: Функція №1 може бути await-нута і повертає IP, функція №2 приймає коллбек
async function function1Awaitable(): Promise<string> {
  try {
    const response = await fetch("https://api.ipify.org?format=json");
    const data = await response.json() as { ip: string };
    return data.ip;
  } catch (error) {
    // Альтернативний API
    const altResponse = await fetch("https://api.ip.sb/ip?format=json");
    const altData = await altResponse.json() as { ip: string };
    return altData.ip;
  }
}

function function2WithCallback(callback: (ip: string) => void): void {
  function1Awaitable()
    .then(ip => callback(ip))
    .catch(error => console.error("Error getting IP:", error));
}

// Main execution
async function main(): Promise<void> {
  console.log("hi");
  console.log("First word length:", getFirstWord("hello world"));
  console.log("User namings:", getUserNamings({ name: "John", surname: "Doe" }));

  // Виконання завдань
  console.log("\n=== HTTP Requests Tasks ===");
  
  // Task 1
  await task1();
  
  // Task 2
  const myIP = await getMyIP();
  console.log("Task 2 - My IP:", myIP);
  
  // Task 3
  const names1 = await getThreeNamesWithPromiseAll();
  console.log("Task 3 - Three names (Promise.all):", names1);
  
  // Task 4
  const names2 = await getThreeNamesSequentially();
  console.log("Task 4 - Three names (sequential):", names2);
  
  // Task 5
  const names3 = await getThreeNamesWithPromises();
  console.log("Task 5 - Three names (promises only):", names3);
  
  // Task 6
  const femaleUser1 = await getFemaleUserWithoutAsync();
  console.log("Task 6 - Female user (no async/await):", `${femaleUser1.name.first} ${femaleUser1.name.last} (${femaleUser1.gender})`);
  
  // Task 7
  const femaleUser2 = await getFemaleUserWithAsync();
  console.log("Task 7 - Female user (async/await):", `${femaleUser2.name.first} ${femaleUser2.name.last} (${femaleUser2.gender})`);
  
  // Task 8
  const ipFromCallback = await function2Awaitable();
  console.log("Task 8 - IP from callback function:", ipFromCallback);
  
  // Task 9
  function2WithCallback((ip) => {
    console.log("Task 9 - IP from awaitable function:", ip);
  });
}

main().catch(console.error);

