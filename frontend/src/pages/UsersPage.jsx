import { useState, useEffect } from 'react';

const API_BASE_URL = '/api';

const ROLE_LABELS = {
  admin: 'مدیر',
  barista: 'باریستا',
  waiter: 'ویتر',
  customer: 'مشتری',
};

const ROLE_COLORS = {
  admin: 'bg-red-500/20 text-red-400',
  barista: 'bg-blue-500/20 text-blue-400',
  waiter: 'bg-green-500/20 text-green-400',
  customer: 'bg-yellow-500/20 text-yellow-400',
};

export default function UsersPage({ getAuthHeader }) {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    role: 'waiter',
  });

  // بارگذاری لیست کاربران
  useEffect(() => {
    let isMounted = true;

    const fetchUsers = async () => {
      try {
        if (isMounted) setLoading(true);
        const response = await fetch(`${API_BASE_URL}/users`, {
          headers: getAuthHeader(),
        });
        if (!response.ok) throw new Error('خطا در دریافت لیست کاربران');
        const data = await response.json();
        if (isMounted) {
          setUsers(data.data || []);
          setError(null);
        }
      } catch (err) {
        console.error('Load users error:', err);
        if (isMounted) setError('خطا در بارگذاری لیست کاربران');
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchUsers();

    return () => {
      isMounted = false;
    };
  }, [getAuthHeader]);

  // تابع بارگذاری مجدد (برای استفاده بعد از ذخیره)
  const loadUsers = async () => {
    try {
      setLoading(true);
      const response = await fetch(`${API_BASE_URL}/users`, {
        headers: getAuthHeader(),
      });
      if (!response.ok) throw new Error('خطا در دریافت لیست کاربران');
      const data = await response.json();
      setUsers(data.data || []);
      setError(null);
    } catch (err) {
      console.error('Load users error:', err);
      setError('خطا در بارگذاری لیست کاربران');
    } finally {
      setLoading(false);
    }
  };

  // باز کردن مودال ایجاد کاربر جدید
  const handleCreate = () => {
    setEditingUser(null);
    setFormData({ name: '', email: '', password: '', role: 'waiter' });
    setIsModalOpen(true);
  };

  // باز کردن مودال ویرایش کاربر
  const handleEdit = (u) => {
    setEditingUser(u);
    setFormData({
      name: u.name || '',
      email: u.email || '',
      password: '',
      role: u.role || 'waiter',
    });
    setIsModalOpen(true);
  };

  // حذف کاربر
  const handleDelete = async (id) => {
    if (!window.confirm('آیا از حذف این کاربر اطمینان دارید؟')) return;

    try {
      const response = await fetch(`${API_BASE_URL}/users/${id}`, {
        method: 'DELETE',
        headers: getAuthHeader(),
      });
      if (!response.ok) throw new Error('خطا در حذف کاربر');
      setUsers((prev) => prev.filter((u) => u.id !== id));
    } catch (err) {
      console.error('Delete user error:', err);
      alert('خطا در حذف کاربر');
    }
  };

  // ذخیره کاربر (ایجاد یا ویرایش)
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.name || !formData.email) {
      alert('نام و ایمیل الزامی است.');
      return;
    }

    if (!editingUser && !formData.password) {
      alert('برای کاربر جدید، رمز عبور الزامی است.');
      return;
    }

    try {
      const url = editingUser
        ? `${API_BASE_URL}/users/${editingUser.id}`
        : `${API_BASE_URL}/users`;
      const method = editingUser ? 'PUT' : 'POST';

      const body = {
        name: formData.name,
        email: formData.email,
        role: formData.role,
      };
      if (formData.password) {
        body.password = formData.password;
      }

      const response = await fetch(url, {
        method,
        headers: {
          ...getAuthHeader(),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || 'خطا در ذخیره کاربر');
      }

      setIsModalOpen(false);
      loadUsers();
    } catch (err) {
      console.error('Save user error:', err);
      alert(err.message);
    }
  };

  const handleChange = (e) => {
    setFormData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  if (loading) {
    return (
      <div className="glass-panel p-12 text-center">
        <div className="text-4xl mb-4 animate-spin">☕</div>
        <p className="text-cafe-light/60">در حال بارگذاری...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-cafe-light">مدیریت کاربران</h1>
        <button
          onClick={handleCreate}
          className="bg-cafe-accent hover:bg-cafe-accent/80 text-cafe-dark font-bold px-6 py-3 rounded-xl transition-all duration-200 flex items-center gap-2"
        >
          <span>➕</span> کاربر جدید
        </button>
      </div>

      {/* Error */}
      {error && (
        <div className="bg-red-500/20 border border-red-500/30 text-red-400 px-4 py-3 rounded-xl">
          {error}
        </div>
      )}

      {/* Users Table */}
      <div className="glass-panel overflow-x-auto">
        <table className="w-full text-right">
          <thead>
            <tr className="border-b border-white/10">
              <th className="p-4 text-cafe-light/60 text-sm">#</th>
              <th className="p-4 text-cafe-light/60 text-sm">نام</th>
              <th className="p-4 text-cafe-light/60 text-sm">ایمیل</th>
              <th className="p-4 text-cafe-light/60 text-sm">نقش</th>
              <th className="p-4 text-cafe-light/60 text-sm">تاریخ ایجاد</th>
              <th className="p-4 text-cafe-light/60 text-sm">عملیات</th>
            </tr>
          </thead>
          <tbody>
            {users.length === 0 ? (
              <tr>
                <td colSpan="6" className="p-8 text-center text-cafe-light/40">
                  کاربری یافت نشد
                </td>
              </tr>
            ) : (
              users.map((u, index) => (
                <tr
                  key={u.id}
                  className="border-b border-white/5 hover:bg-white/5 transition-colors"
                >
                  <td className="p-4 text-cafe-light/50">{index + 1}</td>
                  <td className="p-4 text-cafe-light font-medium">{u.name}</td>
                  <td className="p-4 text-cafe-light/70">{u.email}</td>
                  <td className="p-4">
                    <span
                      className={`px-3 py-1 rounded-lg text-sm font-bold ${ROLE_COLORS[u.role] || 'bg-gray-500/20 text-gray-400'}`}
                    >
                      {ROLE_LABELS[u.role] || u.role}
                    </span>
                  </td>
                  <td className="p-4 text-cafe-light/50 text-sm">
                    {u.created_at
                      ? new Date(u.created_at).toLocaleDateString('fa-IR')
                      : '--'}
                  </td>
                  <td className="p-4">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleEdit(u)}
                        className="bg-blue-500/20 hover:bg-blue-500/30 text-blue-400 px-3 py-1 rounded-lg text-sm transition-colors"
                      >
                        ✏️ ویرایش
                      </button>
                      <button
                        onClick={() => handleDelete(u.id)}
                        className="bg-red-500/20 hover:bg-red-500/30 text-red-400 px-3 py-1 rounded-lg text-sm transition-colors"
                      >
                        🗑️ حذف
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Create/Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="glass-panel w-full max-w-md rounded-2xl overflow-hidden">
            <div className="flex items-center justify-between p-6 border-b border-white/10">
              <h2 className="text-xl font-bold text-cafe-accent">
                {editingUser ? '✏️ ویرایش کاربر' : '➕ کاربر جدید'}
              </h2>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-cafe-light/50 hover:text-cafe-light transition-colors text-2xl"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {/* نام */}
              <div>
                <label className="block text-cafe-light/70 text-sm mb-2">نام *</label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-cafe-light placeholder-cafe-light/30 focus:outline-none focus:border-cafe-accent/50"
                  placeholder="نام کاربر"
                />
              </div>

              {/* ایمیل */}
              <div>
                <label className="block text-cafe-light/70 text-sm mb-2">ایمیل *</label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-cafe-light placeholder-cafe-light/30 focus:outline-none focus:border-cafe-accent/50"
                  placeholder="example@mail.com"
                />
              </div>

              {/* رمز عبور */}
              <div>
                <label className="block text-cafe-light/70 text-sm mb-2">
                  رمز عبور {editingUser ? '(اختیاری)' : '*'}
                </label>
                <input
                  type="password"
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-cafe-light placeholder-cafe-light/30 focus:outline-none focus:border-cafe-accent/50"
                  placeholder="حداقل ۶ کاراکتر"
                />
              </div>

              {/* نقش */}
              <div>
                <label className="block text-cafe-light/70 text-sm mb-2">نقش کاربری</label>
                <select
                  name="role"
                  value={formData.role}
                  onChange={handleChange}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-cafe-light focus:outline-none focus:border-cafe-accent/50"
                  style={{ colorScheme: 'dark' }}
                >
                  <option value="admin" style={{ backgroundColor: '#1a1a2e', color: '#e8d5b7' }}>مدیر</option>
                  <option value="barista" style={{ backgroundColor: '#1a1a2e', color: '#e8d5b7' }}>باریستا</option>
                  <option value="waiter" style={{ backgroundColor: '#1a1a2e', color: '#e8d5b7' }}>ویتر</option>
                  <option value="customer" style={{ backgroundColor: '#1a1a2e', color: '#e8d5b7' }}>مشتری</option>
                </select>
              </div>

              {/* دکمه‌ها */}
              <div className="flex items-center gap-3 pt-4">
                <button
                  type="submit"
                  className="flex-1 bg-cafe-accent hover:bg-cafe-accent/80 text-cafe-dark font-bold py-3 rounded-xl transition-all duration-200"
                >
                  {editingUser ? 'ذخیره تغییرات' : 'ایجاد کاربر'}
                </button>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="flex-1 bg-white/10 hover:bg-white/20 text-cafe-light font-bold py-3 rounded-xl transition-all duration-200"
                >
                  انصراف
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}