import { useEffect, useState } from 'react'

import {
  createManagedUser,
  deleteManagedUser,
  getManagedUsers,
  updateManagedUser,
} from '../../api/user'

const FALLBACK_DEPARTMENTS = ['Purchase', 'Chef']

const defaultForm = {
  username: '',
  full_name: '',
  email: '',
  password: '',
  department: FALLBACK_DEPARTMENTS[0],
}

function toEditableUser(user) {
  return {
    ...user,
    department: user.department || FALLBACK_DEPARTMENTS[0],
    new_password: '',
  }
}

export default function UserManagement({ currentUser, onCurrentUserChange }) {
  const [users, setUsers] = useState([])
  const [departments, setDepartments] = useState(FALLBACK_DEPARTMENTS)
  const [form, setForm] = useState(defaultForm)
  const [loading, setLoading] = useState(true)
  const [creating, setCreating] = useState(false)
  const [savingId, setSavingId] = useState(null)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const loadUsers = async () => {
    setLoading(true)
    setError('')
    try {
      const response = await getManagedUsers()
      setUsers((response.items || []).map(toEditableUser))
      setDepartments(response.departments || FALLBACK_DEPARTMENTS)
    } catch (requestError) {
      setError(requestError.message || 'Unable to load users.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadUsers()
  }, [])

  const updateUserField = (userId, field, value) => {
    setMessage('')
    setError('')
    setUsers((current) =>
      current.map((user) => (user.id === userId ? { ...user, [field]: value } : user)),
    )
  }

  const handleCreate = async (event) => {
    event.preventDefault()
    setCreating(true)
    setMessage('')
    setError('')

    try {
      const response = await createManagedUser(form)
      setForm(defaultForm)
      setMessage(response.message || 'User created')
      await loadUsers()
    } catch (requestError) {
      setError(requestError.message || 'Unable to create user.')
    } finally {
      setCreating(false)
    }
  }

  const handleSave = async (user) => {
    setSavingId(user.id)
    setMessage('')
    setError('')

    try {
      const response = await updateManagedUser(user.id, {
        full_name: user.full_name,
        email: user.email,
        department: user.department,
        is_active: user.is_active,
        new_password: user.new_password,
      })

      const nextUser = toEditableUser(response.item)
      setUsers((current) =>
        current.map((item) => (item.id === user.id ? nextUser : item)),
      )

      if (currentUser?.id === nextUser.id && onCurrentUserChange) {
        onCurrentUserChange(nextUser)
      }

      setMessage(response.message || 'User updated')
    } catch (requestError) {
      setError(requestError.message || 'Unable to update user.')
    } finally {
      setSavingId(null)
    }
  }

  const handleDelete = async (user) => {
    const isProtectedUser = user.username === 'admin' || user.id === currentUser?.id
    if (isProtectedUser) {
      return
    }

    const confirmed = window.confirm(`Remove user "${user.username}"?`)
    if (!confirmed) {
      return
    }

    setSavingId(user.id)
    setMessage('')
    setError('')

    try {
      const response = await deleteManagedUser(user.id)
      setUsers((current) => current.filter((item) => item.id !== user.id))
      setMessage(response.message || 'User deleted')
    } catch (requestError) {
      setError(requestError.message || 'Unable to delete user.')
    } finally {
      setSavingId(null)
    }
  }

  return (
    <section className="module-card">
      <div className="module-header">
        <div>
          <p className="content-label">User Control</p>
          <h2>User Control</h2>
          <p className="card-description">
            Only the primary admin account can add users, remove users, and assign each user to the Purchase or Chef department.
          </p>
        </div>
      </div>

      {message ? <p className="success-message">{message}</p> : null}
      {error ? <p className="error-message">{error}</p> : null}
      {loading ? <p className="loading-text">Loading users...</p> : null}

      {!loading ? (
        <div className="dual-grid">
          <section className="module-card">
            <h3 className="section-title">Create User</h3>
            <form className="profile-form" onSubmit={handleCreate}>
              <label className="field">
                <span>Username</span>
                <input
                  value={form.username}
                  onChange={(event) => setForm((current) => ({ ...current, username: event.target.value }))}
                  placeholder="Username"
                />
              </label>

              <label className="field">
                <span>Full Name</span>
                <input
                  value={form.full_name}
                  onChange={(event) => setForm((current) => ({ ...current, full_name: event.target.value }))}
                  placeholder="Full name"
                />
              </label>

              <label className="field">
                <span>Email</span>
                <input
                  type="email"
                  value={form.email}
                  onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))}
                  placeholder="Email"
                />
              </label>

              <label className="field">
                <span>Password</span>
                <input
                  type="password"
                  value={form.password}
                  onChange={(event) => setForm((current) => ({ ...current, password: event.target.value }))}
                  placeholder="At least 6 characters"
                />
              </label>

              <label className="field">
                <span>Dept</span>
                <select
                  className="table-input"
                  value={form.department}
                  onChange={(event) => setForm((current) => ({ ...current, department: event.target.value }))}
                >
                  {departments.map((department) => (
                    <option key={department} value={department}>
                      {department}
                    </option>
                  ))}
                </select>
              </label>

              <button className="submit-button" type="submit" disabled={creating}>
                {creating ? 'Creating...' : 'Create User'}
              </button>
            </form>
          </section>

          <section className="module-card">
            <h3 className="section-title">User List</h3>
            <div className="table-scroll">
              <table className="data-table user-table">
                <thead>
                  <tr>
                    <th>Username</th>
                    <th>Full Name</th>
                    <th>Email</th>
                    <th>Dept</th>
                    <th>Status</th>
                    <th>Reset Password</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((user) => {
                    const isProtectedUser = user.username === 'admin' || user.id === currentUser?.id

                    return (
                      <tr key={user.id}>
                        <td>{user.username}</td>
                        <td>
                          <input
                            className="table-input"
                            value={user.full_name}
                            onChange={(event) => updateUserField(user.id, 'full_name', event.target.value)}
                          />
                        </td>
                        <td>
                          <input
                            className="table-input"
                            type="email"
                            value={user.email || ''}
                            onChange={(event) => updateUserField(user.id, 'email', event.target.value)}
                          />
                        </td>
                        <td>
                          <select
                            className="table-input"
                            value={user.department}
                            onChange={(event) => updateUserField(user.id, 'department', event.target.value)}
                          >
                            {departments.map((department) => (
                              <option key={department} value={department}>
                                {department}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td>
                          <label className="toggle-row inline-toggle">
                            <input
                              type="checkbox"
                              checked={Boolean(user.is_active)}
                              disabled={user.username === 'admin'}
                              onChange={(event) => updateUserField(user.id, 'is_active', event.target.checked)}
                            />
                            <span>{user.is_active ? 'Active' : 'Inactive'}</span>
                          </label>
                        </td>
                        <td>
                          <input
                            className="table-input"
                            type="password"
                            value={user.new_password}
                            onChange={(event) => updateUserField(user.id, 'new_password', event.target.value)}
                            placeholder="Leave blank"
                          />
                        </td>
                        <td className="action-cell">
                          <button
                            className="mini-button"
                            type="button"
                            disabled={savingId === user.id}
                            onClick={() => handleSave(user)}
                          >
                            Save
                          </button>
                          <button
                            className="mini-button ghost-button"
                            type="button"
                            disabled={savingId === user.id || isProtectedUser}
                            onClick={() => handleDelete(user)}
                          >
                            {isProtectedUser ? 'Protected' : 'Remove'}
                          </button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      ) : null}
    </section>
  )
}
