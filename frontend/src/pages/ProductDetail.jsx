import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Swal from 'sweetalert2';
import { useApp } from '../context/AppContext';
import Topbar from '../components/Topbar';
import Modal from '../components/Modal';
import Avatar from '../components/Avatar';
import { TaskStatusSelect } from '../components/StatusSelect';
import { post, put, del } from '../utils/api';
import { matchMember, matchProduct, fmtDate, prioColor, taskStatusBadge, productStatusBadge, getTodayStr } from '../utils/helpers';

const BLANK = { title: '', type: 'Task', mid: '', prio: 'Med', st: 'Todo', due: '', desc: '' };

export default function ProductDetail() {
  const { pid } = useParams();
  const navigate = useNavigate();
  const { members, products, tasks, refreshTasks, refreshProducts } = useApp();
  const currentUserRole = localStorage.getItem('role');

  const product = products.find(p => String(p.id || p._id) === pid);
  const productTasks = tasks.filter(t => String(t.pid).trim() === pid);

  const [modal,  setModal]  = useState(false);
  const [form,   setForm]   = useState(BLANK);
  const [editId, setEditId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [editTask, setEditTask] = useState(null);
  const [editStatus, setEditStatus] = useState('Todo');
  const [editComment, setEditComment] = useState('');
  const [editSaving, setEditSaving] = useState(false);
  const [infoTask, setInfoTask] = useState(null);
  const [editingCommentId, setEditingCommentId] = useState(null);
  const [editingCommentText, setEditingCommentText] = useState('');

  if (!product) {
    return (
      <div className="flex flex-col h-full">
        <Topbar title="Product not found" />
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <i className="ti ti-alert-triangle text-5xl text-amber-400 block mb-3" />
            <p className="text-gray-500 mb-4">Product not found</p>
            <button className="btn btn-navy" onClick={() => navigate('/sas')}><i className="ti ti-arrow-left" />Back to products</button>
          </div>
        </div>
      </div>
    );
  }

  function openAdd() {
    setForm({ ...BLANK, mid: members[0] ? String(members[0].id || members[0]._id) : '' });
    setEditId(null); setModal(true);
  }

  async function save() {
    if (!form.title.trim()) return Swal.fire({ icon: 'warning', title: 'Title required', confirmButtonColor: '#2E5FA3' });
    setSaving(true);
    try {
      const payload = { ...form, pid: String(pid).trim(), mid: String(form.mid).trim() };
      if (editId) await put(`/tasks/${editId}`, payload);
      else await post('/tasks', payload);
      setModal(false);
      await refreshTasks();
      Swal.fire({ icon: 'success', title: editId ? 'Updated!' : 'Added!', timer: 1500, showConfirmButton: false });
    } catch (e) {
      Swal.fire({ icon: 'error', title: 'Error', text: e.response?.data?.error || e.message, confirmButtonColor: '#C8202F' });
    } finally { setSaving(false); }
  }

  async function changeStatus(task, st) {
    try {
      await put(`/tasks/${task.id || task._id}`, { st });
      await refreshTasks();
    } catch (e) {
      Swal.fire({ icon: 'error', title: 'Error', text: e.message, confirmButtonColor: '#C8202F' });
    }
  }

  async function removeTask(t) {
    const res = await Swal.fire({ title: 'Delete task?', icon: 'warning', showCancelButton: true, confirmButtonColor: '#C8202F', confirmButtonText: 'Delete' });
    if (!res.isConfirmed) return;
    try {
      await del(`/tasks/${t.id || t._id}`);
      await refreshTasks();
      Swal.fire({ icon: 'success', title: 'Deleted', timer: 1200, showConfirmButton: false });
    } catch (e) {
      Swal.fire({ icon: 'error', title: 'Error', text: e.message, confirmButtonColor: '#C8202F' });
    }
  }

  async function removeProduct() {
    const res = await Swal.fire({ title: `Delete "${product.name}"?`, text: 'This will also delete all tasks & bugs under this product.', icon: 'warning', showCancelButton: true, confirmButtonColor: '#C8202F', confirmButtonText: 'Delete' });
    if (!res.isConfirmed) return;
    try {
      await del(`/products/${product.id || product._id}`);
      await refreshProducts();
      navigate('/sas');
      Swal.fire({ icon: 'success', title: 'Product deleted', timer: 1200, showConfirmButton: false });
    } catch (e) {
      Swal.fire({ icon: 'error', title: 'Error', text: e.response?.data?.error || e.message, confirmButtonColor: '#C8202F' });
    }
  }

  function openEdit(task) {
    setEditTask(task);
    setEditStatus(task.st);
    setEditComment('');
  }

  async function saveEdit() {
    setEditSaving(true);
    try {
      const payload = { st: editStatus };
      if (editComment.trim()) payload.comment = editComment.trim();
      if (editStatus === 'Done' && !editTask.completedAt) {
        const d = new Date();
        const p = n => String(n).padStart(2, '0');
        payload.completedAt = `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
      }
      await put(`/tasks/${editTask.id || editTask._id}`, payload);
      setEditTask(null);
      await refreshTasks();
      Swal.fire({ icon: 'success', title: 'Task updated!', timer: 1500, showConfirmButton: false });
    } catch (e) {
      Swal.fire({ icon: 'error', title: 'Error', text: e.response?.data?.error || e.message, confirmButtonColor: '#C8202F' });
    } finally { setEditSaving(false); }
  }

  function openInfo(task) {
    setInfoTask(task);
    setEditingCommentId(null);
    setEditingCommentText('');
  }

  function startEditComment(c) {
    setEditingCommentId(c._id);
    setEditingCommentText(c.text);
  }

  function cancelEditComment() {
    setEditingCommentId(null);
    setEditingCommentText('');
  }

  async function saveEditComment(taskId) {
    if (!editingCommentText.trim()) return;
    try {
      const updated = await put(`/tasks/${taskId}`, { _editComment: { id: editingCommentId, text: editingCommentText.trim() } });
      setEditingCommentId(null);
      setEditingCommentText('');
      setInfoTask(updated);
    } catch (e) {
      Swal.fire({ icon: 'error', title: 'Error', text: e.response?.data?.error || e.message, confirmButtonColor: '#C8202F' });
    }
  }

  async function deleteComment(taskId, commentId) {
    const res = await Swal.fire({ title: 'Delete this comment?', icon: 'warning', showCancelButton: true, confirmButtonColor: '#C8202F', confirmButtonText: 'Delete' });
    if (!res.isConfirmed) return;
    try {
      const updated = await put(`/tasks/${taskId}`, { _deleteComment: commentId });
      setInfoTask(updated);
    } catch (e) {
      Swal.fire({ icon: 'error', title: 'Error', text: e.response?.data?.error || e.message, confirmButtonColor: '#C8202F' });
    }
  }

  const bugs = productTasks.filter(t => t.type === 'Bug' && t.st !== 'Done').length;
  const ov   = productTasks.filter(t => t.st === 'Overdue').length;

  const F = ({ lbl, children }) => <div><label className="form-label">{lbl}</label>{children}</div>;

  return (
    <div className="flex flex-col h-full">
      <Topbar
        title={product.name}
        action={currentUserRole === 'Manager' ? <button className="btn btn-red" onClick={openAdd}><i className="ti ti-plus" />Add item</button> : null}
      />
      <div className="flex-1 overflow-y-auto p-5 space-y-4">
        {/* Product header */}
        <div className="card border-l-[5px] border-brand fade-up">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-lg font-black text-navy flex items-center gap-2">
                <i className={`ti ${product.icon || 'ti-apps'} text-brand text-xl`} />
                {product.name}
              </div>
              <div className="text-sm text-gray-500 mt-1">{product.desc}</div>
            </div>
            <div className="flex items-center gap-2">
              <span className={`badge ${productStatusBadge(product.st)}`}>{product.st}</span>
              {currentUserRole === 'Manager' && <button className="btn btn-del btn-sm" onClick={() => removeProduct()}><i className="ti ti-trash" />Delete</button>}
              <button className="btn btn-ghost btn-sm" onClick={() => navigate('/sas')}><i className="ti ti-arrow-left" />Back</button>
            </div>
          </div>
        </div>

        {/* Metrics */}
        <div className="grid grid-cols-3 gap-3">
          {[['Total items', productTasks.length,'#2E5FA3','ti-list'],['Bugs', bugs, bugs > 0 ? '#C8202F' : '#2E5FA3','ti-bug'],['Overdue', ov, ov > 0 ? '#92400E' : '#2E5FA3','ti-alert-triangle']].map(([lbl, val, color, icon]) => (
            <div key={lbl} className="metric-card fade-up" style={{ borderTopColor: color }}>
              <div className="text-[11px] text-gray-500 font-bold uppercase tracking-wider mb-1"><i className={`ti ${icon} mr-1.5`} style={{color}} />{lbl}</div>
              <div className="text-[28px] font-black" style={{ color: lbl !== 'Total items' && val > 0 ? color : '#1B2A4A' }}>{val}</div>
            </div>
          ))}
        </div>

        {/* Tasks table */}
        <div className="card fade-up">
          <div className="card-hd">
            <span className="card-title flex items-center gap-2"><i className="ti ti-list-check text-brand" />Tasks & bugs</span>
            {currentUserRole === 'Manager' && <button className="btn btn-red btn-sm" onClick={openAdd}><i className="ti ti-plus" />Add item</button>}
          </div>
          {productTasks.length === 0
            ? <div className="empty-state"><i className="ti ti-inbox text-4xl text-gray-300 block mb-2" />No items yet. Add the first task or bug.</div>
            : <div className="table-wrap">
                <table className="table" style={{ minWidth: 720 }}>
                  <thead><tr><th>Title</th><th>Type</th><th>Priority</th><th>Assignee</th><th>Due</th><th>Status</th><th></th></tr></thead>
                  <tbody>
                    {productTasks.map(t => {
                      const m = matchMember(members, t.mid);
                      return (
                        <tr key={t._id}>
                          <td className="font-bold text-navy max-w-[200px] truncate" title={t.title}>{t.title}</td>
                          <td>
                            {t.type === 'Bug'
                              ? <span className="badge badge-red"><i className="ti ti-bug text-[10px]" />Bug</span>
                              : <span className="badge badge-blue"><i className="ti ti-checkbox text-[10px]" />Task</span>
                            }
                          </td>
                          <td><span className="text-xs font-black" style={{ color: prioColor(t.prio) }}>{t.prio}</span></td>
                          <td><Avatar member={m} size={24} /></td>
                          <td className={`text-sm font-semibold ${t.st === 'Overdue' ? 'text-danger' : 'text-gray-600'}`}>{fmtDate(t.due)}</td>
                          <td><TaskStatusSelect value={t.st} onChange={st => changeStatus(t, st)} /></td>
                          <td>
                            <div className="flex gap-1 items-center justify-end">
                              <button className="btn btn-ghost btn-sm" onClick={() => openInfo(t)} title="Info"><i className="ti ti-eye" /></button>
                              <button className="btn btn-ghost btn-sm" onClick={() => openEdit(t)} title="Edit"><i className="ti ti-pencil" /></button>
                              {currentUserRole === 'Manager' && <button className="btn btn-del btn-sm" onClick={() => removeTask(t)} title="Delete"><i className="ti ti-trash" /></button>}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
          }
        </div>
      </div>

      {modal && (
        <Modal
          title={editId ? 'Edit task' : `Add to ${product.name}`}
          icon="ti-checklist"
          onClose={() => setModal(false)}
          footer={
            <>
              <button className="btn btn-ghost" onClick={() => setModal(false)}>Cancel</button>
              <button className="btn btn-navy" onClick={save} disabled={saving}>
                <i className="ti ti-check" />{saving ? 'Saving…' : 'Add item'}
              </button>
            </>
          }
        >
          <div className="grid grid-cols-2 gap-3 mb-3">
            <F lbl="Type">
              <select className="input" value={form.type} onChange={e => setForm(p => ({...p, type: e.target.value}))}>
                <option>Task</option><option>Bug</option>
              </select>
            </F>
            <F lbl="Priority">
              <select className="input" value={form.prio} onChange={e => setForm(p => ({...p, prio: e.target.value}))}>
                <option>High</option><option>Med</option><option>Low</option>
              </select>
            </F>
          </div>
          <div className="mb-3">
            <label className="form-label">Title *</label>
            <input className="input" value={form.title} onChange={e => setForm(p => ({...p, title: e.target.value}))} placeholder="Task or bug description" />
          </div>
          <div className="grid grid-cols-2 gap-3 mb-3">
            <F lbl="Assign to">
              <select className="input" value={form.mid} onChange={e => setForm(p => ({...p, mid: e.target.value}))}>
                {members.map(m => <option key={m._id} value={String(m.id || m._id)}>{m.name}</option>)}
              </select>
            </F>
            <F lbl="Due date">
              <input className="input" type="date" value={form.due || ''} onChange={e => setForm(p => ({...p, due: e.target.value}))} />
            </F>
          </div>
          <div className="mb-1">
            <F lbl="Status">
              <select className="input" value={form.st} onChange={e => setForm(p => ({...p, st: e.target.value}))}>
                {['Todo','In progress','Review','Done','Overdue'].map(s => <option key={s}>{s}</option>)}
              </select>
            </F>
          </div>
        </Modal>
      )}

      {editTask && (
        <Modal title="Edit task" icon="ti-pencil" onClose={() => setEditTask(null)}
          footer={
            <>
              <button className="btn btn-ghost" onClick={() => setEditTask(null)}>Cancel</button>
              <button className="btn btn-navy" onClick={saveEdit} disabled={editSaving}>
                <i className="ti ti-check" />{editSaving ? 'Saving\u2026' : 'Save'}
              </button>
            </>
          }
        >
          <p className="text-sm text-gray-500 mb-3 font-semibold truncate max-w-full">{editTask.title}</p>
          <div className="mb-3">
            <label className="form-label">Status</label>
            <TaskStatusSelect value={editStatus} onChange={setEditStatus} />
          </div>
          <div className="mb-1">
            <label className="form-label">Add comment</label>
            <textarea className="input" rows={3} value={editComment} onChange={e => setEditComment(e.target.value)} placeholder="Write a comment\u2026" />
          </div>
        </Modal>
      )}

      {infoTask && (
        <Modal title="Task details" icon="ti-eye" onClose={() => setInfoTask(null)}
          footer={
            <button className="btn btn-navy" onClick={() => setInfoTask(null)}><i className="ti ti-check" />Close</button>
          }
        >
          <div className="space-y-3">
            <div>
              <label className="form-label">Task</label>
              <p className="text-sm font-semibold text-navy">{infoTask.title}</p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="form-label">Type</label>
                <p>{infoTask.type === 'Bug' ? <span className="badge badge-red"><i className="ti ti-bug text-[10px]" />Bug</span> : <span className="badge badge-blue"><i className="ti ti-checkbox text-[10px]" />Task</span>}</p>
              </div>
              <div>
                <label className="form-label">Product</label>
                <p className="text-sm text-gray-600">{matchProduct(products, infoTask.pid)?.name || '\u2014'}</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="form-label">Assignee</label>
                <p className="text-sm text-gray-600">{matchMember(members, infoTask.mid)?.name || '\u2014'}</p>
              </div>
              <div>
                <label className="form-label">Priority</label>
                <p className="text-sm font-black" style={{ color: prioColor(infoTask.prio) }}>{infoTask.prio}</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="form-label">Due date</label>
                <p className="text-sm text-gray-600">{fmtDate(infoTask.due)}</p>
              </div>
              <div>
                <label className="form-label">Status</label>
                <p><span className={`badge ${taskStatusBadge(infoTask.st)}`}>{infoTask.st}</span></p>
              </div>
            </div>
            {infoTask.completedAt && (
              <div className="bg-green-50 border border-green-200 rounded-lg px-3 py-2">
                <p className="text-sm font-semibold text-green-800"><i className="ti ti-circle-check mr-1" />Completed on: {infoTask.completedAt}{infoTask.completedBy ? <span> by {infoTask.completedBy}</span> : ''}</p>
              </div>
            )}
            {infoTask.desc && (
              <div>
                <label className="form-label">Description</label>
                <p className="text-sm text-gray-700 whitespace-pre-wrap">{infoTask.desc}</p>
              </div>
            )}
            {infoTask.comments && infoTask.comments.length > 0 && (
              <div>
                <label className="form-label">Comments ({infoTask.comments.length})</label>
                <div className="space-y-2 max-h-36 overflow-y-auto">
                  {infoTask.comments.map((c, i) => (
                    <div key={c._id || i} className="bg-gray-50 rounded-lg px-3 py-2 text-sm group">
                      {editingCommentId === c._id ? (
                        <div className="space-y-1.5">
                          <textarea className="input text-sm" rows={2} value={editingCommentText} onChange={e => setEditingCommentText(e.target.value)} />
                          <div className="flex gap-1.5">
                            <button className="btn btn-navy btn-xs" onClick={() => saveEditComment(infoTask.id || infoTask._id)}><i className="ti ti-check" />Save</button>
                            <button className="btn btn-ghost btn-xs" onClick={cancelEditComment}>Cancel</button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-gray-700 flex-1">{c.text}</p>
                            <div className="flex gap-1 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                              <button className="text-gray-400 hover:text-navy text-xs" onClick={() => startEditComment(c)} title="Edit comment"><i className="ti ti-pencil" /></button>
                              <button className="text-gray-400 hover:text-danger text-xs" onClick={() => deleteComment(infoTask.id || infoTask._id, c._id)} title="Delete comment"><i className="ti ti-trash" /></button>
                            </div>
                          </div>
                          <p className="text-[10px] text-gray-400 mt-0.5">{c.by && <><span className="font-medium text-gray-500">{c.by}</span> · </>}{fmtDate(c.createdAt)}</p>
                        </>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </Modal>
      )}
    </div>
  );
}
