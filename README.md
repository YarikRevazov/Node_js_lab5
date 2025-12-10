# 🧩 Лабораторная работа №5

## Тема: Архитектурные стили и протоколы взаимодействия Web-API

---

## 🎯 Цель работы

Целью лабораторной работы было изучить альтернативные архитектурные стили взаимодействия Web-API, отличные от REST, и реализовать один из них в дополнение к существующему приложению.
В ходе выполнения я интегрировал в проект поддержку GraphQL, сохранив уже реализованный REST API из предыдущей лабораторной работы.
Это позволило сделать взаимодействие с сервером более гибким и сократить количество запросов к API.

---

## ⚙️ Шаг 1. Анализ архитектурных стилей API

Перед выбором подхода я кратко проанализировал основные архитектурные стили:

### GraphQL

* Позволяет клиенту самому определять, какие данные ему нужны.
* Работает через один endpoint (/graphql).
* Экономит сетевые ресурсы: вместо нескольких REST-запросов можно получить всю нужную информацию одним запросом.
* Подходит для сложных структур данных (например, задач с категориями и пользователями).

### WebSockets

* Используется для двусторонней связи в реальном времени.
* Подходит для чатов, мониторинга и live-обновлений.

### WebHooks

* Применяются для уведомлений о событиях (например, создание задачи вызывает POST-запрос на сторонний сервис).

### SOAP

* Старый протокол на основе XML.
* Поддерживает строгую типизацию, но сложен для современных JS-приложений.

---

## 💡 Шаг 2. Выбор типа Web-API и обоснование

Для интеграции я выбрал GraphQL, так как он:

1. Позволяет клиенту получать только те данные, которые ему реально нужны.
   Например, можно запросить список задач вместе с категориями и пользователями одним запросом.
2. Упрощает работу с зависимыми сущностями (Todo ↔️ Category ↔️ User).
3. Хорошо сочетается с уже существующим REST API и базой данных PostgreSQL.
4. Улучшает производительность и удобство при работе с фронтендом.

Таким образом, GraphQL идеально подошёл для расширения функциональности сервиса без переписывания старых маршрутов.

---

## 🧩 Шаг 3. Установка и настройка GraphQL

Я установил необходимые пакеты:

npm install express-graphql graphql

Создал новый файл:
📄 graphql/schema.js

const { GraphQLObjectType, GraphQLSchema, GraphQLList, GraphQLInt, GraphQLString, GraphQLBoolean, GraphQLNonNull } = require('graphql');
const { Todo, Category, User } = require('../models');

// Типы
const CategoryType = new GraphQLObjectType({
  name: 'Category',
  fields: () => ({
    id: { type: GraphQLInt },
    name: { type: GraphQLString }
  })
});

const TodoType = new GraphQLObjectType({
  name: 'Todo',
  fields: () => ({
    id: { type: GraphQLInt },
    title: { type: GraphQLString },
    completed: { type: GraphQLBoolean },
    category: {
      type: CategoryType,
      resolve: async (todo) => await Category.findByPk(todo.category_id)
    }
  })
});

// Query: получение данных
const RootQuery = new GraphQLObjectType({
  name: 'Query',
  fields: {
    todos: {
      type: new GraphQLList(TodoType),
      resolve: async () => await Todo.findAll()
    },
    categories: {
      type: new GraphQLList(CategoryType),
      resolve: async () => await Category.findAll()
    }
  }
});

// Mutation: создание задачи
const Mutation = new GraphQLObjectType({
  name: 'Mutation',
  fields: {
    addTodo: {
      type: TodoType,
      args: {
        title: { type: new GraphQLNonNull(GraphQLString) },
        category_id: { type: GraphQLInt }
      },
      resolve: async (_, { title, category_id }) => {
        const todo = await Todo.create({ title, category_id, completed: false });
        return todo;
      }
    }
  }
});

module.exports = new GraphQLSchema({
  query: RootQuery,
  mutation: Mutation
});

---

## 🧱 Шаг 4. Подключение GraphQL к приложению

📄 В app.js я добавил:
const { graphqlHTTP } = require('express-graphql');
const schema = require('./graphql/schema');

app.use('/graphql', graphqlHTTP({
  schema,
  graphiql: true  // интерфейс для тестов в браузере
}));

Теперь GraphQL-доступен по адресу:
👉 [http://localhost:3000/graphql](http://localhost:3000/graphql)

---

## 🔍 Шаг 5. Тестирование запросов

Через GraphiQL я проверил работу запросов и мутаций.

### 📌 Пример запроса:

{
  todos {
    id
    title
    completed
    category {
      name
    }
  }
}

📤 Ответ:

{
  "data": {
    "todos": [
      { "id": 1, "title": "Купить хлеб", "completed": false, "category": { "name": "Покупки" } },
      { "id": 2, "title": "Выучить GraphQL", "completed": true, "category": { "name": "Учёба" } }
    ]
  }
}

### 📌 Пример мутации:

mutation {
  addTodo(title: "Проверить GraphQL", category_id: 1) {
    id
    title
    completed
  }
}

📤 Ответ:

{
  "data": {
    "addTodo": { "id": 3, "title": "Проверить GraphQL", "completed": false }
  }
}

✅ Всё работает корректно: новые задачи создаются, категории подтягиваются, REST API остаётся функциональным.

---

## 🧠 Шаг 6. Интеграция с существующей архитектурой

GraphQL был встроен поверх существующего REST API, не ломая старую логику.
Теперь клиент может выбирать, что использовать:

* REST — для простых операций (GET /api/todos)
* GraphQL — для сложных выборок (вложенные категории, фильтры и т.п.)

Валидация и авторизация (через JWT) остались неизменными.
Вызовы GraphQL проходят через те же middleware, что и обычные REST-запросы.

---

## 🧾 Контрольные вопросы

### 1. Отличия REST и GraphQL

| Критерий              | REST                              | GraphQL                         |
| --------------------- | --------------------------------- | ------------------------------- |
| Количество эндпоинтов | Несколько (по ресурсам)           | Один /graphql                 |
| Формат данных         | Фиксированный                     | Клиент сам выбирает             |
| Запросы               | CRUD через методы HTTP            | Queries и Mutations             |
| Производительность    | Иногда требует несколько запросов | Все нужные данные — за 1 запрос |

---

### 2. Когда GraphQL лучше REST

GraphQL эффективнее, когда:

* нужно объединять связанные данные (например, задача → категория → пользователь);
* важно сократить количество запросов с фронтенда;
* структура данных сложная и часто изменяется.

---

### 3. Недостатки GraphQL

* Более сложная настройка сервера;
* Не всегда удобно кэшировать ответы;
* При ошибках сложнее отлаживать, чем в REST.

---

### 4. Интеграция GraphQL с существующей архитектурой

Я добавил GraphQL в виде отдельного middleware /graphql, используя существующие модели (Todo, Category, User) и авторизацию JWT.
REST API продолжает работать параллельно.
Таким образом, приложение стало поддерживать гибридную архитектуру REST + GraphQL.

---

## 🧩 Вывод

В ходе лабораторной работы я:

* изучил принципы работы GraphQL и его отличия от REST;
* добавил в проект GraphQL-сервер с типами, запросами и мутациями;
* обеспечил совместную работу GraphQL и REST API;
* убедился, что новый подход уменьшает нагрузку на сеть и делает клиентскую часть гибче.

GraphQL доказал свою эффективность при работе со связанными данными и стал отличным дополнением к REST API.
Теперь приложение поддерживает как традиционные HTTP-запросы, так и современные гибкие запросы через GraphQL. 🚀

---

