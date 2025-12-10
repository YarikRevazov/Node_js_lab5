// schema.js
const {
  GraphQLObjectType,
  GraphQLSchema,
  GraphQLList,
  GraphQLInt,
  GraphQLString,
  GraphQLBoolean,
  GraphQLNonNull,
} = require('graphql');

const { Todo, Category, User } = require('../models');

// === Тип категории ===
const CategoryType = new GraphQLObjectType({
  name: 'Category',
  description: 'Категория задач',
  fields: () => ({
    id: { type: GraphQLInt },
    name: { type: GraphQLString },
  }),
});

// === Тип задачи ===
const TodoType = new GraphQLObjectType({
  name: 'Todo',
  description: 'Задача пользователя',
  fields: () => ({
    id: { type: GraphQLInt },
    title: { type: GraphQLString },
    completed: { type: GraphQLBoolean },
    category: {
      type: CategoryType,
      resolve: async (todo) => {
        if (!todo.category_id) return null;
        return await Category.findByPk(todo.category_id);
      },
    },
  }),
});

// === ЗАПРОСЫ (Queries) ===
const RootQuery = new GraphQLObjectType({
  name: 'Query',
  description: 'Основные запросы GraphQL',
  fields: {
    // Получить все задачи
    todos: {
      type: new GraphQLList(TodoType),
      description: 'Получить все задачи',
      resolve: async () => await Todo.findAll(),
    },

    // Получить все категории
    categories: {
      type: new GraphQLList(CategoryType),
      description: 'Получить все категории',
      resolve: async () => await Category.findAll(),
    },

    // Получить задачу по ID
    todo: {
      type: TodoType,
      args: { id: { type: GraphQLInt } },
      description: 'Получить задачу по ID',
      resolve: async (_, { id }) => await Todo.findByPk(id),
    },
  },
});

// === МУТАЦИИ (Mutations) ===
const Mutation = new GraphQLObjectType({
  name: 'Mutation',
  description: 'Изменение данных (создание, обновление, удаление)',
  fields: {
    // Создать новую задачу
    addTodo: {
      type: TodoType,
      description: 'Создать новую задачу',
      args: {
        title: { type: new GraphQLNonNull(GraphQLString) },
        category_id: { type: GraphQLInt },
      },
      resolve: async (_, { title, category_id }) => {
        // простая валидация
        if (title.trim().length < 2 || title.trim().length > 120) {
          throw new Error('Название должно содержать от 2 до 120 символов');
        }

        // Проверка, если указана категория — существует ли она
        if (category_id) {
          const category = await Category.findByPk(category_id);
          if (!category) {
            throw new Error('Категория с указанным ID не найдена');
          }
        }

        // Создание задачи
        const todo = await Todo.create({
          title: title.trim(),
          category_id: category_id || null,
          completed: false,
        });

        return todo;
      },
    },

    // Обновить статус задачи
    updateTodoStatus: {
      type: TodoType,
      description: 'Обновить статус выполнения задачи',
      args: {
        id: { type: new GraphQLNonNull(GraphQLInt) },
        completed: { type: new GraphQLNonNull(GraphQLBoolean) },
      },
      resolve: async (_, { id, completed }) => {
        const todo = await Todo.findByPk(id);
        if (!todo) throw new Error('Задача не найдена');
        todo.completed = completed;
        await todo.save();
        return todo;
      },
    },
  },
});

module.exports = new GraphQLSchema({
  query: RootQuery,
  mutation: Mutation,
});
