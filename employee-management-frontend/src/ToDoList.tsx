import { useEffect, useState } from 'react';
import { useAuth } from './AuthContext';
import Layout from './Layout';
import axios from 'axios';
import { Plus, Pencil, Trash2, Check } from 'lucide-react';

interface Todo {
  id: string;
  text: string;
  completed: boolean;
}

export default function ToDoList() {
  const { token } = useAuth();
  const [todos, setTodos] = useState<Todo[]>([]);
  const [newTask, setNewTask] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchTodos = async () => {
    try {
      const res = await axios.get('/api/todos', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setTodos(res.data);
    } catch (error) {
      console.error('Failed to load todos', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) fetchTodos();
  }, [token]);

  const addTodo = async () => {
    if (!newTask.trim()) return;
    try {
      const res = await axios.post(
        '/api/todos',
        { text: newTask.trim() },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setTodos([res.data, ...todos]);
      setNewTask('');
    } catch (error) {
      console.error('Failed to add todo', error);
    }
  };

  const toggleTodo = async (todo: Todo) => {
    try {
      const res = await axios.patch(
        `/api/todos/${todo.id}`,
        { completed: !todo.completed },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setTodos(todos.map(t => (t.id === todo.id ? res.data : t)));
    } catch (error) {
      console.error('Failed to update todo', error);
    }
  };

  const startEdit = (todo: Todo) => {
    setEditingId(todo.id);
    setEditText(todo.text);
  };

  const saveEdit = async (id: string) => {
    if (!editText.trim()) return;
    try {
      const res = await axios.patch(
        `/api/todos/${id}`,
        { text: editText.trim() },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setTodos(todos.map(t => (t.id === id ? res.data : t)));
      setEditingId(null);
      setEditText('');
    } catch (error) {
      console.error('Failed to edit todo', error);
    }
  };

  const deleteTodo = async (id: string) => {
    try {
      await axios.delete(`/api/todos/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setTodos(todos.filter(t => t.id !== id));
    } catch (error) {
      console.error('Failed to delete todo', error);
    }
  };

  const completedCount = todos.filter(t => t.completed).length;
  const totalCount = todos.length;
  const progressPercent = totalCount ? Math.round((completedCount / totalCount) * 100) : 0;

  return (
    <Layout>
      <div className="max-w-xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-extrabold text-white drop-shadow-lg tracking-tight">
            To-Do App
          </h1>
        </div>

        {/* Keep it Up Card */}
        <div className="relative rounded-3xl bg-white/10 backdrop-blur-xl border border-white/20 p-6 mb-6 shadow-2xl">
          <div className="flex items-center justify-between">
            <div className="flex-1">
              <p className="text-white font-bold text-lg mb-3">Keep it Up!</p>
              <div className="h-2 w-full bg-white/20 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-pink-500 to-rose-400 rounded-full transition-all duration-500"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>
            <div className="ml-6 w-20 h-20 rounded-full bg-pink-500/90 flex items-center justify-center text-white font-extrabold text-xl shadow-lg shrink-0">
              {completedCount} / {totalCount}
            </div>
          </div>
        </div>

        {/* Add Task Input */}
        <div className="flex items-center gap-3 mb-6">
          <input
            type="text"
            value={newTask}
            onChange={(e) => setNewTask(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && addTodo()}
            placeholder="Add a new task..."
            className="flex-1 bg-white/15 backdrop-blur-xl border border-white/20 rounded-full px-5 py-3 text-white placeholder-white/60 text-sm focus:outline-none focus:ring-2 focus:ring-pink-400"
          />
          <button
            onClick={addTodo}
            className="w-11 h-11 rounded-full bg-pink-500 hover:bg-pink-600 text-white flex items-center justify-center shadow-lg transition-all shrink-0"
          >
            <Plus size={22} />
          </button>
        </div>

        {/* Todo List */}
        {loading ? (
          <p className="text-center text-white/70">Loading tasks...</p>
        ) : todos.length === 0 ? (
          <div className="bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl p-8 text-center text-white/70">
            No tasks yet. Add your first task above!
          </div>
        ) : (
          <div className="space-y-3">
            {todos.map(todo => (
              <div
                key={todo.id}
                className="flex items-center gap-3 bg-white/15 backdrop-blur-xl border border-white/20 rounded-full px-4 py-3 shadow-lg"
              >
                {/* Check / Uncheck */}
                <button
                  onClick={() => toggleTodo(todo)}
                  className={`w-7 h-7 rounded-full border-2 flex items-center justify-center shrink-0 transition-all ${
                    todo.completed
                      ? 'bg-pink-500 border-pink-500 text-white'
                      : 'border-white/50 text-transparent hover:border-pink-400'
                  }`}
                >
                  <Check size={16} />
                </button>

                {/* Task Text or Edit Input */}
                {editingId === todo.id ? (
                  <input
                    value={editText}
                    onChange={(e) => setEditText(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && saveEdit(todo.id)}
                    className="flex-1 bg-white/20 rounded-full px-4 py-1.5 text-white text-sm outline-none focus:ring-2 focus:ring-pink-400"
                    autoFocus
                  />
                ) : (
                  <span
                    className={`flex-1 text-sm font-semibold ${
                      todo.completed ? 'line-through text-white/60' : 'text-white'
                    }`}
                  >
                    {todo.text}
                  </span>
                )}

                {/* Actions */}
                <div className="flex items-center gap-2 shrink-0">
                  {editingId === todo.id ? (
                    <button
                      onClick={() => saveEdit(todo.id)}
                      className="w-8 h-8 rounded-full bg-green-500 hover:bg-green-600 text-white flex items-center justify-center transition"
                    >
                      <Check size={15} />
                    </button>
                  ) : (
                    <button
                      onClick={() => startEdit(todo)}
                      className="w-8 h-8 rounded-full bg-amber-400 hover:bg-amber-500 text-white flex items-center justify-center transition"
                    >
                      <Pencil size={14} />
                    </button>
                  )}
                  <button
                    onClick={() => deleteTodo(todo.id)}
                    className="w-8 h-8 rounded-full bg-rose-500 hover:bg-rose-600 text-white flex items-center justify-center transition"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
}
