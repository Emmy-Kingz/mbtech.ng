import { useState, useEffect, useMemo } from 'react';
import { createRoot } from 'react-dom/client';
        import { 
            LayoutDashboard, Users, ShoppingBag, Mail, Lock, LogOut, Check,
            ShieldAlert, Loader2, CreditCard, Search, Phone, MapPin,
            Clock, Package, CheckCircle, XCircle, ShieldCheck,
            ChevronLeft, ChevronRight, Kanban, Plus, Download,
            Trash2, MessageSquare, Inbox, Send, AlertCircle
        } from 'lucide-react';
import { signInWithEmailAndPassword, onAuthStateChanged, signOut } from 'firebase/auth';
import { collection, onSnapshot, doc, updateDoc, deleteDoc, addDoc, serverTimestamp, writeBatch } from 'firebase/firestore';
import { auth, db } from '../lib/firebase.js';
import { APP_ID } from '../lib/config.js';
import { isAdminUser, isSuperAdminUser } from '../lib/adminAuth.js';
import { csvCell, productImageUrl, categoryFallbackImage } from '../lib/utils.js';
import '../styles/admin.css';
import CampaignWorkspace from './CampaignWorkspace.jsx';

const appId = APP_ID;


        // --- COMPONENTS ---
        function Toast({ message, type, onClose }) {
            useEffect(() => { const timer = setTimeout(onClose, 3500); return () => clearTimeout(timer); }, [onClose]);
            const bgClass = type === 'success' ? 'bg-emerald-600' : type === 'error' ? 'bg-red-600' : 'bg-brand-blue';
            return (
                <div className="fixed bottom-6 right-6 z-[80] animate-[slideUp_0.3s_ease-out]">
                    <div className={bgClass + " text-white px-6 py-3 rounded-xl shadow-lg flex items-center gap-3 font-bold"}>
                        {type === 'success' ? <Check size={18}/> : type === 'error' ? <ShieldAlert size={18}/> : <CheckCircle size={18}/>}
                        {message}
                    </div>
                </div>
            );
        }

        function GlobalFooter() {
            return (
                <footer className="bg-brand-dark text-slate-400 pt-16 pb-12 border-t border-slate-800 mt-auto">
                    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-12 border-b border-slate-800 pb-12 mb-8">
                            <div className="md:col-span-2">
                                <div className="flex items-center gap-3 mb-6">
                                    <img src="logo.png" alt="Mbtech Logo" className="h-10 w-auto object-contain" onError={(e)=>{e.target.style.display='none'}}/>
                                    <div>
                                        <h4 className="text-xl font-extrabold text-white tracking-tight uppercase">MBTECH <span className="text-brand-blue">NG</span></h4>
                                        <p className="text-xs text-brand-orange font-bold uppercase tracking-widest">Innovating Africa</p>
                                    </div>
                                </div>
                                <p className="text-sm leading-relaxed max-w-sm mb-6 text-slate-400">
                                    MBTECH NG CRM & Administrative Dashboard. This environment is secured and restricted to authorized personnel only.
                                </p>
                            </div>
                            <div>
                                <h4 className="text-white font-bold mb-6 tracking-wide uppercase text-sm">Quick Links</h4>
                                <ul className="space-y-4 text-sm">
                                    <li><a href="index.html" className="hover:text-brand-orange transition-colors flex items-center gap-2">Live Website</a></li>
                                    <li><a href="admin.html" className="hover:text-brand-orange transition-colors flex items-center gap-2">Admin Workspace</a></li>
                                </ul>
                            </div>
                            <div>
                                <h4 className="text-white font-bold mb-6 tracking-wide uppercase text-sm">Contact Support</h4>
                                <ul className="space-y-4 text-sm">
                                    <li className="flex items-center gap-3"><Phone size={16} className="text-brand-blue"/> +234 708 467 2771</li>
                                    <li className="flex items-center gap-3"><Mail size={16} className="text-brand-blue"/> support@mbtech.ng</li>
                                </ul>
                            </div>
                        </div>
                        <div className="text-center text-xs font-medium">
                            <p>&copy; {new Date().getFullYear()} Mesobest Technology. All rights reserved.</p>
                        </div>
                    </div>
                </footer>
            );
        }

        function OrderDetailsModal({ order, isSuperAdmin, onClose, onUpdateStatus, onUpdatePaymentStatus, onDeleteOrder }) {
            const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
            if (!order) return null;

            return (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 modal-overlay bg-slate-900/60 backdrop-blur-sm">
                    <div className="bg-white rounded-[2rem] shadow-xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden modal-content">
                        <div className="px-8 py-6 border-b border-slate-100 flex justify-between items-center bg-slate-50">
                            <div>
                                <h3 className="text-xl font-extrabold text-brand-dark">Order Details</h3>
                                <p className="text-sm text-slate-500 font-medium mt-1">ID: {order.id}</p>
                            </div>
                            <button onClick={onClose} className="p-2 bg-white rounded-full text-slate-400 hover:text-slate-700 shadow-sm transition-colors"><XCircle size={24}/></button>
                        </div>
                        <div className="p-8 overflow-y-auto flex-1 space-y-8">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="bg-slate-50 p-5 rounded-2xl border border-slate-100">
                                    <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Customer</h4>
                                    <p className="font-extrabold text-slate-900 text-lg mb-1">{order.userName || order.customerName}</p>
                                    <p className="text-sm text-slate-600 flex items-center gap-2 mb-1"><Phone size={14} className="text-brand-blue"/> {order.contact || order.customerPhone}</p>
                                    {order.address && <p className="text-sm text-slate-600 flex items-start gap-2"><MapPin size={14} className="text-brand-orange mt-0.5 shrink-0"/> {order.address}</p>}
                                </div>
                                <div className="bg-blue-50 p-5 rounded-2xl border border-blue-100 flex flex-col">
                                    <h4 className="text-xs font-bold text-brand-blue uppercase tracking-wider mb-3">Payment Info</h4>
                                    <p className="font-extrabold text-brand-dark text-2xl mb-2">₦{(order.total || order.totalAmount || 0).toLocaleString()}</p>
                                    <div className="flex items-center gap-2 text-sm font-bold text-slate-700 mb-2">
                                        <CreditCard size={16} className="text-brand-blue"/> Method: <span className="uppercase">{order.method || order.paymentMethod}</span>
                                    </div>
                                    <div className="flex items-center justify-between mt-auto pt-3 border-t border-blue-200/50">
                                        <div className="flex items-center gap-2 text-sm font-bold">
                                            <ShieldCheck size={16} className={(order.paymentStatus || order.status) === 'Paid' ? 'text-emerald-500' : 'text-amber-500'}/>
                                            <span className={(order.paymentStatus || order.status) === 'Paid' ? 'text-emerald-600 uppercase' : 'text-amber-600 uppercase'}>{order.paymentStatus || order.status || 'pending'}</span>
                                        </div>
                                        {order.paymentMethod === 'whatsapp' ? <button onClick={() => onUpdatePaymentStatus(order.id, order.paymentStatus === 'Manually Confirmed' ? 'Pending' : 'Manually Confirmed')} className="text-[10px] font-bold uppercase tracking-wider bg-white px-2 py-1 rounded shadow-sm text-slate-600 hover:text-brand-blue transition-colors">Manual confirmation</button> : <span className="text-xs text-slate-600">Verified by payment provider</span>}
                                    </div>
                                </div>
                            </div>
                            <div>
                                <h4 className="font-extrabold text-slate-900 mb-4 flex items-center gap-2"><ShoppingBag size={18} className="text-brand-blue"/> Order Items</h4>
                                <div className="space-y-3">
                                    {(order.items || []).map((item, idx) => (
                                        <div key={idx} className="flex justify-between items-center p-4 border border-slate-100 rounded-xl bg-white shadow-sm">
                                            <div className="flex items-center gap-4">
                                                <div className="w-12 h-12 bg-slate-100 rounded-lg overflow-hidden shrink-0"><img src={productImageUrl(item.image, item.category)} alt={item.name || 'Product image'} className="w-full h-full object-cover" onError={(e)=>{e.currentTarget.onerror=null; e.currentTarget.src=categoryFallbackImage(item.category)}}/></div>
                                                <div><p className="font-bold text-slate-800 line-clamp-1">{item.name || item.title}</p><p className="text-sm text-slate-500">Qty: {item.qty || 1}</p></div>
                                            </div>
                                            <p className="font-extrabold text-brand-dark">₦{((item.price || 0) * (item.qty || 1)).toLocaleString()}</p>
                                        </div>
                                    ))}
                                </div>
                            </div>
                            <div>
                                <h4 className="font-extrabold text-slate-900 mb-4 flex items-center gap-2"><Package size={18} className="text-brand-orange"/> Fulfillment Status</h4>
                                <div className="flex flex-wrap sm:flex-nowrap gap-3">
                                    {['Pending', 'Processing', 'Completed', 'Cancelled'].map(status => {
                                        const isActive = order.status?.toLowerCase() === status.toLowerCase() || (order.fulfillmentStatus?.toLowerCase() === status.toLowerCase());
                                        return (
                                        <button key={status} onClick={() => onUpdateStatus(order.id, status)} className={`flex-1 py-3 px-2 rounded-xl font-bold text-xs sm:text-sm uppercase tracking-wider border transition-all ${isActive ? 'bg-brand-dark text-white border-brand-dark shadow-md' : 'bg-white text-slate-500 border-slate-200 hover:bg-slate-50'}`}>{status}</button>
                                        )
                                    })}
                                </div>
                            </div>

                            {/* Super Admin Deletion Zone */}
                            {isSuperAdmin && (
                                <div className="mt-8 pt-6 border-t border-red-100 bg-red-50 p-6 rounded-2xl">
                                    <h4 className="font-extrabold text-red-900 mb-2 flex items-center gap-2"><ShieldAlert size={18}/> Danger Zone</h4>
                                    {!showDeleteConfirm ? (
                                        <button onClick={() => setShowDeleteConfirm(true)} className="px-5 py-2.5 bg-white border border-red-200 text-red-600 text-sm font-bold rounded-xl hover:bg-red-600 hover:text-white transition-colors flex items-center gap-2">
                                            <Trash2 size={16}/> Delete Order Record
                                        </button>
                                    ) : (
                                        <div className="flex items-center gap-3 bg-red-100 p-4 rounded-xl border border-red-200">
                                            <span className="text-sm font-bold text-red-800">Are you absolutely sure?</span>
                                            <button onClick={() => onDeleteOrder(order.id)} className="px-4 py-2 bg-red-600 text-white text-sm font-bold rounded-xl shadow-sm hover:bg-red-700 transition-colors">Yes, Delete</button>
                                            <button onClick={() => setShowDeleteConfirm(false)} className="px-4 py-2 bg-white text-slate-700 border border-slate-200 text-sm font-bold rounded-xl hover:bg-slate-50 transition-colors">Cancel</button>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            );
        }

        function CustomerProfileModal({ customer, orders, notes, onClose, onAddNote }) {
            const [newNote, setNewNote] = useState('');
            if (!customer) return null;

            const handleNoteSubmit = (e) => {
                e.preventDefault();
                if (!newNote.trim()) return;
                onAddNote(customer.email, newNote);
                setNewNote('');
            };

            return (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 modal-overlay bg-slate-900/60 backdrop-blur-sm">
                    <div className="bg-white rounded-[2rem] shadow-xl w-full max-w-5xl h-[90vh] flex flex-col overflow-hidden modal-content">
                        <div className="px-8 py-6 border-b border-slate-100 flex justify-between items-center bg-slate-50 shrink-0">
                            <div className="flex items-center gap-4">
                                <div className="w-12 h-12 bg-brand-blue/10 text-brand-blue rounded-full flex items-center justify-center font-extrabold text-xl">{customer.name?.charAt(0) || 'U'}</div>
                                <div>
                                    <h3 className="text-xl font-extrabold text-brand-dark">{customer.name}</h3>
                                    <p className="text-sm text-slate-500 font-medium">{customer.email} • {customer.phone || 'No phone'}</p>
                                </div>
                            </div>
                            <button onClick={onClose} className="p-2 bg-white rounded-full text-slate-400 hover:text-slate-700 shadow-sm transition-colors"><XCircle size={24}/></button>
                        </div>
                        
                        <div className="flex flex-col lg:flex-row flex-1 overflow-hidden">
                            <div className="w-full lg:w-1/2 border-r border-slate-100 flex flex-col bg-slate-50/50">
                                <div className="p-6 border-b border-slate-100">
                                    <h4 className="font-extrabold text-slate-900 flex items-center gap-2"><ShoppingBag size={18} className="text-brand-blue"/> Order & Lead History</h4>
                                </div>
                                <div className="flex-1 overflow-y-auto p-6 space-y-4">
                                    {orders.length === 0 ? (
                                        <p className="text-sm text-slate-500 text-center py-8">No order history found for this email.</p>
                                    ) : orders.map(order => (
                                        <div key={order.id} className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                                            <div className="flex justify-between items-start mb-2">
                                                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">{order.createdAt?.seconds ? new Date(order.createdAt.seconds*1000).toLocaleDateString() : 'Recent'}</span>
                                                <span className={`text-[10px] font-extrabold uppercase tracking-wider px-2 py-1 rounded ${(order.fulfillmentStatus || order.status || '').toLowerCase() === 'completed' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>{order.fulfillmentStatus || order.status}</span>
                                            </div>
                                            <p className="font-bold text-slate-800 text-sm mb-1">{(order.items || []).map(i => i.name || i.title).join(', ')}</p>
                                            <p className="text-brand-blue font-extrabold">₦{(order.total || order.totalAmount || 0).toLocaleString()}</p>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            <div className="w-full lg:w-1/2 flex flex-col bg-white">
                                <div className="p-6 border-b border-slate-100">
                                    <h4 className="font-extrabold text-slate-900 flex items-center gap-2"><Kanban size={18} className="text-brand-orange"/> Activity & Notes</h4>
                                </div>
                                <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-slate-50/30">
                                    {notes.length === 0 ? (
                                        <p className="text-sm text-slate-500 text-center py-8">No notes added yet. Keep track of conversations here.</p>
                                    ) : notes.map(note => (
                                        <div key={note.id} className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm relative">
                                            <div className="absolute top-4 right-4 text-[10px] font-bold text-slate-400">{note.createdAt?.seconds ? new Date(note.createdAt.seconds*1000).toLocaleString() : 'Just now'}</div>
                                            <p className="text-sm text-slate-700 whitespace-pre-wrap mt-2">{note.text}</p>
                                        </div>
                                    ))}
                                </div>
                                <div className="p-6 border-t border-slate-100 bg-slate-50">
                                    <form onSubmit={handleNoteSubmit} className="flex gap-3">
                                        <input type="text" value={newNote} onChange={(e) => setNewNote(e.target.value)} placeholder="Type a note about this customer..." className="flex-1 px-4 py-3 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-blue outline-none text-sm transition-all" />
                                        <button type="submit" disabled={!newNote.trim()} className="px-6 py-3 bg-brand-dark text-white font-bold rounded-xl hover:bg-slate-800 transition-colors disabled:opacity-50 flex items-center gap-2"><Plus size={18}/> Add</button>
                                    </form>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            );
        }

        function Pagination({ currentPage, totalPages, onPageChange }) {
            if (totalPages <= 1) return null;
            return (
                <div className="flex items-center justify-between gap-2 mt-6">
                    <button onClick={() => onPageChange(currentPage - 1)} disabled={currentPage === 1} className="px-4 py-2 bg-white border border-slate-200 rounded-xl text-sm font-bold disabled:opacity-50 disabled:cursor-not-allowed hover:bg-slate-50 transition-colors flex items-center gap-1"><ChevronLeft size={16}/> Previous</button>
                    <span className="text-sm font-bold text-slate-600">Page {currentPage} of {totalPages}</span>
                    <button onClick={() => onPageChange(currentPage + 1)} disabled={currentPage === totalPages} className="px-4 py-2 bg-white border border-slate-200 rounded-xl text-sm font-bold disabled:opacity-50 disabled:cursor-not-allowed hover:bg-slate-50 transition-colors flex items-center gap-1">Next <ChevronRight size={16}/></button>
                </div>
            );
        }

        // --- MAIN APP ---
        function App() {
            const [hasAdminAccess, setHasAdminAccess] = useState(false);
            const [currentUserEmail, setCurrentUserEmail] = useState('');
            const [isSuperAdmin, setIsSuperAdmin] = useState(false);
            const [isAuthenticating, setIsAuthenticating] = useState(false);
            const [authError, setAuthError] = useState('');
            const [username, setUsername] = useState('');
            const [password, setPassword] = useState('');
            
            const [activeTab, setActiveTab] = useState('overview');
            const [orders, setOrders] = useState([]);
            const [leads, setLeads] = useState([]);
            const [registeredUsers, setRegisteredUsers] = useState([]);
            const [allNotes, setAllNotes] = useState([]);
            const [chatFollowups, setChatFollowups] = useState([]);
            const [selectedChatFollowup, setSelectedChatFollowup] = useState(null);
            const [chatSearchTerm, setChatSearchTerm] = useState('');
            const [chatStatusFilter, setChatStatusFilter] = useState('all');
            const [chatResponse, setChatResponse] = useState('');
            
            const [orderStatusFilter, setOrderStatusFilter] = useState('all');
            const [orderSearchTerm, setOrderSearchTerm] = useState('');
            const [customerSearchTerm, setCustomerSearchTerm] = useState('');
            const [customerSegment, setCustomerSegment] = useState('all');
            const [orderCurrentPage, setOrderCurrentPage] = useState(1);
            const [customerCurrentPage, setCustomerCurrentPage] = useState(1);
            const ordersPerPage = 10;
            const customersPerPage = 10;

            const [toast, setToast] = useState(null);
            const [selectedOrder, setSelectedOrder] = useState(null);
            const [selectedCustomer, setSelectedCustomer] = useState(null);
            
            useEffect(() => {
                const unsubscribe = onAuthStateChanged(auth, (user) => {
                    isAdminUser(user).then((ok) => {
                        setHasAdminAccess(ok);
                        setCurrentUserEmail(ok ? user.email : '');
                        if (user && !user.isAnonymous && !ok) setAuthError('This account is not on the admins list.');
                    });
                    isSuperAdminUser(user).then(setIsSuperAdmin);
                });
                return () => unsubscribe();
            }, []);

            useEffect(() => {
                if (!hasAdminAccess) return;
                
                const qOrders = collection(db, 'artifacts', appId, 'public', 'data', 'mbtech_orders');
                const unsubOrders = onSnapshot(qOrders, (snap) => {
                    const data = snap.docs.map(d => ({ id: d.id, ...d.data() }));
                    data.sort((a,b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
                    setOrders(data);
                });
                
                const qLeads = collection(db, 'artifacts', appId, 'public', 'data', 'mbtech_connect_leads');
                const unsubLeads = onSnapshot(qLeads, (snap) => {
                    const data = snap.docs.map(d => ({ id: d.id, ...d.data() }));
                    data.sort((a,b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
                    setLeads(data);
                });

                const unsubUsers = onSnapshot(collection(db, 'artifacts', appId, 'public', 'data', 'mbtech_users'), snap => {
                    setRegisteredUsers(snap.docs.map(d => ({ id: d.id, ...d.data() })));
                }, () => setRegisteredUsers([]));
                const qNotes = collection(db, 'artifacts', appId, 'public', 'data', 'mbtech_crm_notes');
                const unsubNotes = onSnapshot(qNotes, (snap) => {
                    const data = snap.docs.map(d => ({ id: d.id, ...d.data() }));
                    data.sort((a,b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
                    setAllNotes(data);
                });

                const qChatFollowups = collection(db, 'artifacts', appId, 'public', 'data', 'mbtech_chat_followups');
                const unsubChatFollowups = onSnapshot(qChatFollowups, (snap) => {
                    const data = snap.docs.map(d => ({ id: d.id, ...d.data() }));
                    data.sort((a,b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
                    setChatFollowups(data);
                    setSelectedChatFollowup((current) => current ? data.find((item) => item.id === current.id) || null : null);
                });

                return () => { unsubOrders(); unsubLeads(); unsubNotes(); unsubChatFollowups(); unsubUsers(); };
            }, [hasAdminAccess]);

            const customers = useMemo(() => {
                const map = new Map();
                const stamp = (value) => value?.seconds ? value.seconds : (value instanceof Date ? Math.floor(value.getTime() / 1000) : 0);
                const add = (record, source) => {
                    const email = String(record.email || record.customerEmail || '').trim().toLowerCase();
                    if (!email) return;
                    const existing = map.get(email) || {
                        name: '', email, phone: '', sources: new Set(), createdAt: null,
                        lastActivity: null, registered: false, orderCount: 0, paidTotal: 0,
                    };
                    existing.name ||= record.name || record.userName || record.customerName || '';
                    existing.phone ||= record.phone || record.contact || record.customerPhone || '';
                    existing.sources.add(source);
                    if (record.createdAt && (!existing.createdAt || stamp(record.createdAt) < stamp(existing.createdAt))) existing.createdAt = record.createdAt;
                    if (stamp(record.createdAt) > stamp(existing.lastActivity)) existing.lastActivity = record.createdAt;
                    map.set(email, existing);
                    return existing;
                };
                chatFollowups.forEach((item) => add(item, 'Chat follow-up'));
                leads.forEach((item) => add(item, 'Website lead'));
                orders.forEach((order) => {
                    const customer = add(order, 'Store customer');
                    if (!customer) return;
                    customer.orderCount += 1;
                    const paymentStatus = String(order.paymentStatus || '').toLowerCase();
                    const fulfillmentStatus = String(order.fulfillmentStatus || order.status || '').toLowerCase();
                    if (['paid', 'manually confirmed'].includes(paymentStatus) && fulfillmentStatus !== 'cancelled') {
                        const paidAmount = Number(order.total || order.totalAmount || 0);
                        if (Number.isFinite(paidAmount) && paidAmount > 0) customer.paidTotal += paidAmount;
                    }
                });
                registeredUsers.forEach((user) => {
                    const customer = add(user, 'Registered account');
                    if (customer) customer.registered = true;
                });
                return Array.from(map.values()).map((customer) => ({
                    ...customer,
                    source: Array.from(customer.sources).join(' · '),
                    sources: Array.from(customer.sources),
                })).sort((a,b) => stamp(b.lastActivity) - stamp(a.lastActivity));
            }, [orders, leads, chatFollowups, registeredUsers]);

            const filteredCustomers = useMemo(() => {
                const term = customerSearchTerm.trim().toLowerCase();
                return customers.filter((customer) => {
                    const matchesTerm = !term || [customer.name, customer.email, customer.phone, customer.source]
                        .some((value) => String(value || '').toLowerCase().includes(term));
                    const matchesSegment = customerSegment === 'all'
                        || (customerSegment === 'registered' && customer.registered)
                        || (customerSegment === 'buyers' && customer.orderCount > 0)
                        || (customerSegment === 'leads' && customer.sources.includes('Website lead'))
                        || (customerSegment === 'chat' && customer.sources.includes('Chat follow-up'));
                    return matchesTerm && matchesSegment;
                });
            }, [customers, customerSearchTerm, customerSegment]);

            const filteredOrders = useMemo(() => {
                let result = [...orders];
                if (orderStatusFilter !== 'all') {
                    result = result.filter(o => (o.status?.toLowerCase() === orderStatusFilter) || (o.fulfillmentStatus?.toLowerCase() === orderStatusFilter));
                }
                if (orderSearchTerm) {
                    const term = orderSearchTerm.toLowerCase();
                    result = result.filter(o => 
                        o.id.toLowerCase().includes(term) || 
                        (o.userName && o.userName.toLowerCase().includes(term)) || 
                        (o.customerName && o.customerName.toLowerCase().includes(term)) || 
                        (o.email && o.email.trim().toLowerCase().includes(term)) ||
                        (o.customerEmail && o.customerEmail.toLowerCase().includes(term))
                    );
                }
                return result;
            }, [orders, orderStatusFilter, orderSearchTerm]);

            const paginatedOrders = useMemo(() => {
                const start = (orderCurrentPage - 1) * ordersPerPage;
                return filteredOrders.slice(start, start + ordersPerPage);
            }, [filteredOrders, orderCurrentPage]);
            const totalOrderPages = Math.ceil(filteredOrders.length / ordersPerPage);

            const paginatedCustomers = useMemo(() => {
                const start = (customerCurrentPage - 1) * customersPerPage;
                return filteredCustomers.slice(start, start + customersPerPage);
            }, [filteredCustomers, customerCurrentPage]);
            const totalCustomerPages = Math.ceil(filteredCustomers.length / customersPerPage);

            const filteredChatFollowups = useMemo(() => {
                const term = chatSearchTerm.trim().toLowerCase();
                return chatFollowups.filter((followup) => {
                    const statusMatches = chatStatusFilter === 'all' || (followup.status || 'New') === chatStatusFilter;
                    const textMatches = !term || [followup.name, followup.email, followup.enquiry, followup.context]
                        .some((value) => String(value || '').toLowerCase().includes(term));
                    return statusMatches && textMatches;
                });
            }, [chatFollowups, chatSearchTerm, chatStatusFilter]);

            const showToast = (msg, type='success') => setToast({message: msg, type});

            const exportOrders = () => {
                if (filteredOrders.length === 0) return showToast('No orders match the current filters', 'info');
                const headers = ['Order ID', 'Date', 'Customer', 'Email', 'Phone', 'Amount', 'Payment Status', 'Fulfillment Status'];
                const escapeCsv = (value) => `"${csvCell(value).replaceAll('"', '""')}"`;
                const rows = filteredOrders.map((order) => [
                    order.id,
                    order.createdAt?.seconds ? new Date(order.createdAt.seconds * 1000).toISOString() : '',
                    order.customerName || order.userName || '',
                    order.customerEmail || order.email || '',
                    order.customerPhone || order.contact || '',
                    order.totalAmount || order.total || 0,
                    order.paymentStatus || order.status || '',
                    order.fulfillmentStatus || order.status || '',
                ]);
                const csv = [headers, ...rows].map((row) => row.map(escapeCsv).join(',')).join('\n');
                const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
                const link = document.createElement('a');
                link.href = url;
                link.download = `mbtech_orders_${new Date().toISOString().slice(0, 10)}.csv`;
                link.click();
                URL.revokeObjectURL(url);
                showToast(`Exported ${filteredOrders.length} orders`);
            };

            const exportCustomers = () => {
                if (filteredCustomers.length === 0) return showToast('No customers match the current filters', 'info');
                const headers = ['Name', 'Email', 'Phone', 'Sources', 'Registered account', 'Order count', 'Paid total (NGN)'];
                const rows = filteredCustomers.map((customer) => [
                    customer.name, customer.email, customer.phone, customer.source,
                    customer.registered ? 'Yes' : 'No', customer.orderCount, customer.paidTotal,
                ]);
                const escapeCsv = (value) => `"${csvCell(value).replaceAll('"', '""')}"`;
                const csv = [headers, ...rows].map((row) => row.map(escapeCsv).join(',')).join('\n');
                const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
                const link = document.createElement('a');
                link.href = url;
                link.download = `mbtech_customers_${new Date().toISOString().slice(0, 10)}.csv`;
                link.click();
                URL.revokeObjectURL(url);
                showToast(`Exported ${filteredCustomers.length} customers`);
            };
            
            const handleLogin = async (e) => {
                e.preventDefault();
                setIsAuthenticating(true);
                setAuthError('');
                let loginEmail = username.trim();
                if (!loginEmail.includes('@')) loginEmail = `${loginEmail}@mbtech.ng`;
                try {
                    await signInWithEmailAndPassword(auth, loginEmail, password);
                } catch (err) {
                    let errorMessage = err.message.replace('Firebase: ', '');
                    if (err.code === 'auth/invalid-credential' || err.code === 'auth/wrong-password') errorMessage = "Invalid username or password.";
                    else if (err.code === 'auth/user-not-found') errorMessage = "Admin user not found.";
                    else if (err.code === 'auth/too-many-requests') errorMessage = "Too many attempts. Please try again later.";
                    setAuthError(errorMessage);
                }
                setIsAuthenticating(false);
            };

            const handleLogout = async () => { await signOut(auth); setHasAdminAccess(false); };
            
            const updateOrderStatus = async (orderId, newStatus) => {
                try {
                    const docRef = doc(db, 'artifacts', appId, 'public', 'data', 'mbtech_orders', orderId);
                    await updateDoc(docRef, { fulfillmentStatus: newStatus });
                    showToast(`Order status updated to ${newStatus}`);
                    setSelectedOrder(prev => prev ? {...prev, fulfillmentStatus: newStatus} : null);
                } catch (e) { showToast(e.message, 'error'); }
            };
            
            const updatePaymentStatus = async (orderId, newStatus) => {
                try {
                    const docRef = doc(db, 'artifacts', appId, 'public', 'data', 'mbtech_orders', orderId);
                    await updateDoc(docRef, { paymentStatus: newStatus });
                    showToast(`Payment status updated to ${newStatus}`);
                    setSelectedOrder(prev => prev ? {...prev, paymentStatus: newStatus} : null);
                } catch (e) { showToast(e.message, 'error'); }
            };

            const handleDeleteOrder = async (orderId) => {
                try {
                    const docRef = doc(db, 'artifacts', appId, 'public', 'data', 'mbtech_orders', orderId);
                    await deleteDoc(docRef);
                    showToast(`Order successfully deleted`);
                    setSelectedOrder(null);
                } catch (e) { showToast(e.message, 'error'); }
            };

            const updateLeadStatus = async (leadId, newStatus) => {
                try {
                    const docRef = doc(db, 'artifacts', appId, 'public', 'data', 'mbtech_connect_leads', leadId);
                    await updateDoc(docRef, { status: newStatus });
                    showToast(`Lead moved to ${newStatus}`);
                } catch(e) { showToast(e.message, 'error'); }
            };

            const deleteLead = async (lead) => {
                if (!window.confirm(`Permanently delete the lead for ${lead.name || lead.email || 'this contact'} from Firebase and the CRM?`)) return;
                try {
                    const leadRef = doc(db, 'artifacts', appId, 'public', 'data', 'mbtech_connect_leads', lead.id);
                    if (lead.marketingOptIn === true && lead.email) {
                        const batch = writeBatch(db);
                        batch.set(doc(collection(db, 'artifacts', appId, 'public', 'data', 'mbtech_email_jobs')), {
                            type: 'contact-remove', sourceId: lead.id, targetEmail: lead.email.trim().toLowerCase(),
                            title: 'Remove deleted lead from opt-in list', status: 'queued', createdAt: serverTimestamp(),
                        });
                        batch.delete(leadRef);
                        await batch.commit();
                    } else {
                        await deleteDoc(leadRef);
                    }
                    showToast('Lead deleted from Firebase and CRM');
                } catch(e) { showToast(e.message, 'error'); }
            };

            const updateChatFollowup = async (followupId, patch) => {
                try {
                    const docRef = doc(db, 'artifacts', appId, 'public', 'data', 'mbtech_chat_followups', followupId);
                    await updateDoc(docRef, { ...patch, updatedAt: serverTimestamp() });
                    showToast(patch.status ? `Follow-up moved to ${patch.status}` : 'Follow-up response saved');
                } catch(e) { showToast(e.message, 'error'); }
            };

            const saveChatResponse = async () => {
                const text = chatResponse.trim();
                if (!selectedChatFollowup) return;
                if (text.length < 3) return showToast('Enter a response before saving', 'error');
                await updateChatFollowup(selectedChatFollowup.id, {
                    status: 'Contacted',
                    response: text,
                    respondedBy: currentUserEmail,
                });
                setChatResponse('');
            };

            const handleAddNote = async (email, text) => {
                try {
                    await addDoc(collection(db, 'artifacts', appId, 'public', 'data', 'mbtech_crm_notes'), {
                        email: email.trim().toLowerCase(),
                        text,
                        author: 'Admin',
                        createdAt: serverTimestamp()
                    });
                    showToast('Note added successfully');
                } catch { showToast('Error adding note', 'error'); }
            };

            if (!hasAdminAccess) {
                return (
                    <div className="flex-1 flex items-center justify-center p-4 py-20 bg-slate-50 font-sans">
                        <div className="bg-white p-8 sm:p-10 rounded-[2rem] shadow-2xl w-full max-w-md border border-slate-100 animate-in fade-in zoom-in-95">
                            <div className="text-center mb-8">
                                <div className="w-16 h-16 bg-brand-blue/10 text-brand-blue rounded-2xl flex items-center justify-center mx-auto mb-4"><Lock size={32}/></div>
                                <h1 className="text-3xl font-extrabold text-brand-dark mb-2 tracking-tight">Admin Portal</h1>
                                <p className="text-slate-500 text-sm">Secure CRM Access</p>
                            </div>
                            <form onSubmit={handleLogin} className="space-y-5">
                                <div>
                                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2 ml-1">Username or Email</label>
                                    <input type="text" value={username} onChange={(e) => setUsername(e.target.value)} placeholder="admin" required className="w-full px-5 py-3.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-blue/30 focus:border-brand-blue outline-none text-slate-800 transition-all font-bold"/>
                                </div>
                                <div>
                                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2 ml-1">Password</label>
                                    <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" required className="w-full px-5 py-3.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-blue/30 focus:border-brand-blue outline-none text-slate-800 transition-all font-bold"/>
                                </div>
                                {authError && (<div className="text-red-600 text-sm font-bold text-center bg-red-50 p-3 rounded-xl border border-red-100 flex items-center justify-center gap-2"><ShieldAlert size={16}/> {authError}</div>)}
                                <button type="submit" disabled={isAuthenticating} className="w-full py-4 mt-2 bg-brand-dark hover:bg-slate-800 text-white rounded-xl font-bold shadow-lg transition-all flex items-center justify-center gap-2">
                                    {isAuthenticating ? <Loader2 className="animate-spin"/> : <Lock size={18}/>} Login to CRM
                                </button>
                            </form>
                        </div>
                    </div>
                );
            }

            const revenue = orders.filter(o => ((o.paymentStatus === 'Paid' || o.paymentStatus === 'Manually Confirmed') && (o.fulfillmentStatus || o.status || '').toLowerCase() !== 'cancelled')).reduce((acc, o) => acc + (o.total || o.totalAmount || 0), 0);
            
            const leadColumns = ['Pending', 'Contacted', 'Converted', 'Lost'];
            const pipelineLeads = leadColumns.reduce((acc, col) => {
                acc[col] = leads.filter(l => (l.status || 'Pending') === col);
                return acc;
            }, {});

            return (
                <div className="flex-1 flex flex-col font-sans bg-[#f8fafc] min-h-screen">
                    <nav className="bg-white border-b border-slate-200 sticky top-0 z-30 shadow-sm">
                        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex justify-between h-16 sm:h-20 items-center">
                            <div className="flex items-center gap-3">
                                <img src="logo.png" alt="MBTECH" className="h-8 sm:h-10 w-auto object-contain" onError={(e)=>{e.target.style.display='none'}}/>
                                <div className="border-l-2 border-slate-200 pl-3">
                                    <h1 className="text-lg sm:text-xl font-extrabold text-brand-dark leading-none">CRM <span className="text-brand-blue">Portal</span></h1>
                                </div>
                            </div>
                            <div className="flex items-center gap-4">
                                <div className="hidden md:flex flex-col text-right">
                                    <span className="text-xs font-bold text-slate-900 leading-tight">{currentUserEmail}</span>
                                    <span className="text-[10px] text-slate-500 uppercase font-bold tracking-widest">{isSuperAdmin ? 'Super Admin' : 'Admin'}</span>
                                </div>
                                <button onClick={handleLogout} className="text-slate-500 hover:text-red-600 font-bold text-sm flex items-center gap-2 transition-colors bg-slate-50 hover:bg-red-50 px-4 py-2 rounded-lg"><LogOut size={16}/> <span className="hidden sm:inline">Logout</span></button>
                            </div>
                        </div>
                    </nav>

                    <div className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col md:flex-row gap-8">
                        <aside className="w-full md:w-64 shrink-0">
                            <div className="bg-white rounded-[2rem] border border-slate-200 p-3 sm:p-4 shadow-sm md:sticky md:top-28 flex overflow-x-auto md:flex-col gap-2 snap-x hide-scrollbar">
                                <button onClick={() => setActiveTab('overview')} className={`snap-start whitespace-nowrap flex-1 md:w-full flex justify-center md:justify-start items-center gap-3 px-4 py-3.5 rounded-xl font-bold transition-all ${activeTab === 'overview' ? 'bg-brand-blue text-white shadow-md shadow-blue-500/20' : 'text-slate-600 hover:bg-slate-50'}`}><LayoutDashboard size={20}/> <span className="hidden sm:block md:block">Overview</span></button>
                                <button onClick={() => setActiveTab('pipeline')} className={`snap-start whitespace-nowrap flex-1 md:w-full flex justify-center md:justify-start items-center gap-3 px-4 py-3.5 rounded-xl font-bold transition-all ${activeTab === 'pipeline' ? 'bg-brand-blue text-white shadow-md shadow-blue-500/20' : 'text-slate-600 hover:bg-slate-50'}`}><Kanban size={20}/> <span className="hidden sm:block md:block">Lead Pipeline</span></button>
                                <button onClick={() => setActiveTab('chat-followups')} className={`snap-start whitespace-nowrap flex-1 md:w-full flex justify-center md:justify-start items-center gap-3 px-4 py-3.5 rounded-xl font-bold transition-all ${activeTab === 'chat-followups' ? 'bg-brand-blue text-white shadow-md shadow-blue-500/20' : 'text-slate-600 hover:bg-slate-50'}`}><MessageSquare size={20}/> <span className="hidden sm:block md:block">Chat Follow-ups</span>{chatFollowups.filter(f => f.status === 'New').length > 0 && <span className="ml-auto bg-red-500 text-white text-[10px] w-5 h-5 rounded-full flex items-center justify-center">{chatFollowups.filter(f => f.status === 'New').length}</span>}</button>
                                <button onClick={() => setActiveTab('orders')} className={`snap-start whitespace-nowrap flex-1 md:w-full flex justify-center md:justify-start items-center gap-3 px-4 py-3.5 rounded-xl font-bold transition-all ${activeTab === 'orders' ? 'bg-brand-blue text-white shadow-md shadow-blue-500/20' : 'text-slate-600 hover:bg-slate-50'}`}><ShoppingBag size={20}/> <span className="hidden sm:block md:block">Sales / Orders</span></button>
                                <button onClick={() => setActiveTab('customers')} className={`snap-start whitespace-nowrap flex-1 md:w-full flex justify-center md:justify-start items-center gap-3 px-4 py-3.5 rounded-xl font-bold transition-all ${activeTab === 'customers' ? 'bg-brand-blue text-white shadow-md shadow-blue-500/20' : 'text-slate-600 hover:bg-slate-50'}`}><Users size={20}/> <span className="hidden sm:block md:block">Customers</span></button>
                                <button onClick={() => setActiveTab('campaigns')} className={`snap-start whitespace-nowrap flex-1 md:w-full flex justify-center md:justify-start items-center gap-3 px-4 py-3.5 rounded-xl font-bold transition-all ${activeTab === 'campaigns' ? 'bg-brand-blue text-white shadow-md' : 'text-slate-600 hover:bg-slate-50'}`} aria-label="Email campaigns"><Mail size={20}/> <span className="hidden sm:block md:block">Email campaigns</span></button>
                            </div>
                        </aside>

                        <main className="flex-1 min-w-0 pb-12">
                            {/* OVERVIEW TAB */}
                            {activeTab === 'campaigns' && <CampaignWorkspace />}
                            {activeTab === 'overview' && (
                                <div className="space-y-6 animate-in fade-in">
                                    <h2 className="text-3xl font-extrabold text-slate-900 mb-6">CRM Dashboard</h2>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6">
                                        <div className="bg-white p-6 rounded-[2rem] border border-slate-200 shadow-sm hover:shadow-md transition-shadow"><div className="w-12 h-12 bg-blue-50 text-brand-blue rounded-xl flex items-center justify-center mb-4"><ShoppingBag size={24}/></div><p className="text-slate-500 text-xs font-bold uppercase tracking-wider mb-1">Total Orders</p><p className="text-3xl font-extrabold text-brand-dark">{orders.length}</p></div>
                                        <div className="bg-white p-6 rounded-[2rem] border border-slate-200 shadow-sm hover:shadow-md transition-shadow"><div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-xl flex items-center justify-center mb-4"><CreditCard size={24}/></div><p className="text-slate-500 text-xs font-bold uppercase tracking-wider mb-1">Gross Revenue</p><p className="text-3xl font-extrabold text-brand-dark">₦{revenue.toLocaleString()}</p></div>
                                        <div className="bg-white p-6 rounded-[2rem] border border-slate-200 shadow-sm hover:shadow-md transition-shadow"><div className="w-12 h-12 bg-orange-50 text-brand-orange rounded-xl flex items-center justify-center mb-4"><Users size={24}/></div><p className="text-slate-500 text-xs font-bold uppercase tracking-wider mb-1">Unique Contacts</p><p className="text-3xl font-extrabold text-brand-dark">{customers.length}</p></div>
                                        <button onClick={() => setActiveTab('chat-followups')} className="text-left bg-white p-6 rounded-[2rem] border border-slate-200 shadow-sm hover:shadow-md hover:border-brand-blue/30 transition-all"><div className="w-12 h-12 bg-purple-50 text-brand-purple rounded-xl flex items-center justify-center mb-4"><Inbox size={24}/></div><p className="text-slate-500 text-xs font-bold uppercase tracking-wider mb-1">Chat Follow-ups</p><p className="text-3xl font-extrabold text-brand-dark">{chatFollowups.filter(f => f.status === 'New').length}<span className="text-xs text-slate-400 ml-2">new</span></p></button>
                                    </div>
                                    <div className="bg-white p-8 rounded-[2rem] border border-slate-200 shadow-sm mt-8">
                                        <h3 className="font-extrabold text-xl text-slate-900 mb-4 flex items-center gap-2"><Kanban size={20} className="text-brand-blue"/> Sales Funnel Overview</h3>
                                        <p className="text-slate-600 mb-6">Track the progress of your generated leads and inquiries below.</p>
                                        <div className="flex flex-wrap gap-4">
                                            {leadColumns.map(col => (
                                                <div key={col} className="flex-1 min-w-[120px] bg-slate-50 p-4 rounded-xl border border-slate-100 flex items-center justify-between">
                                                    <span className="font-bold text-slate-700">{col}</span>
                                                    <span className="bg-white px-3 py-1 rounded-full shadow-sm text-brand-blue font-extrabold">{pipelineLeads[col].length}</span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* PIPELINE TAB */}
                            {activeTab === 'pipeline' && (
                                <div className="space-y-6 animate-in fade-in h-full flex flex-col">
                                    <h2 className="text-3xl font-extrabold text-slate-900 mb-2">Lead Pipeline</h2>
                                    <p className="text-slate-500 mb-6">Manage inquiries, student leads, and project requests.</p>
                                    
                                    <div className="flex gap-6 overflow-x-auto pb-4 flex-1">
                                        {leadColumns.map(col => (
                                            <div key={col} className="flex-1 min-w-[300px] flex flex-col bg-slate-100/50 rounded-2xl p-4 border border-slate-200">
                                                <div className="flex justify-between items-center mb-4 px-2">
                                                    <h3 className="font-extrabold text-slate-800 uppercase tracking-wider text-sm">{col}</h3>
                                                    <span className="bg-slate-200 text-slate-600 text-xs font-bold px-2 py-1 rounded-full">{pipelineLeads[col].length}</span>
                                                </div>
                                                <div className="space-y-4 flex-1 overflow-y-auto pr-2 hide-scrollbar">
                                                    {pipelineLeads[col].map(lead => (
                                                        <div key={lead.id} className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
                                                            <div className="flex justify-between items-start mb-2">
                                                                <span className="text-[10px] font-extrabold uppercase bg-brand-blue/10 text-brand-blue px-2 py-1 rounded">{lead.type || 'Lead'}</span>
                                                                <span className="text-[10px] text-slate-400 font-bold">{lead.createdAt?.seconds ? new Date(lead.createdAt.seconds*1000).toLocaleDateString() : 'New'}</span>
                                                            </div>
                                                            <h4 className="font-bold text-slate-900 leading-tight mb-1">{lead.name}</h4>
                                                            <p className="text-xs text-slate-500 mb-3 truncate">{lead.opportunity || lead.skill || 'General Inquiry'}</p>
                                                            {lead.email && <a href={`mailto:${lead.email}`} onClick={event => event.stopPropagation()} className="block text-xs font-medium text-brand-blue hover:underline truncate">{lead.email}</a>}
                                                            {lead.phone && <a href={`tel:${lead.phone}`} onClick={event => event.stopPropagation()} className="block text-xs text-slate-500 mt-1">{lead.phone}</a>}
                                                            <p className={`mt-2 text-[10px] font-bold uppercase tracking-wider ${lead.marketingOptIn === true ? 'text-emerald-700' : 'text-slate-400'}`}>{lead.marketingOptIn === true ? 'Brevo consent recorded' : 'No Brevo consent'}</p>
                                                            <select 
                                                                value={col} 
                                                                onChange={(e) => updateLeadStatus(lead.id, e.target.value)}
                                                                className="w-full bg-slate-50 border border-slate-200 text-xs font-bold text-slate-700 rounded-lg p-2 outline-none cursor-pointer hover:border-brand-blue"
                                                            >
                                                                {leadColumns.map(c => <option key={c} value={c}>Move to {c}</option>)}
                                                            </select>
                                                            <button type="button" onClick={() => deleteLead(lead)} className="mt-2 w-full flex items-center justify-center gap-2 rounded-lg border border-red-100 px-3 py-2 text-xs font-bold text-red-600 hover:border-red-200 hover:bg-red-50"><Trash2 size={14}/> Delete lead</button>
                                                        </div>
                                                    ))}
                                                    {pipelineLeads[col].length === 0 && (
                                                        <div className="text-center py-8 text-slate-400 text-sm font-medium border-2 border-dashed border-slate-200 rounded-xl">Empty</div>
                                                    )}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* CHAT FOLLOW-UPS TAB */}
                            {activeTab === 'chat-followups' && (
                                <div className="space-y-6 animate-in fade-in">
                                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                                        <div>
                                            <h2 className="text-3xl font-extrabold text-slate-900">Chat Follow-ups</h2>
                                            <p className="text-slate-500 mt-1">Sales enquiries collected from the website chatbot.</p>
                                        </div>
                                        <div className="relative w-full sm:w-72">
                                            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"/>
                                            <input value={chatSearchTerm} onChange={(e) => setChatSearchTerm(e.target.value)} placeholder="Search enquiries..." className="w-full pl-10 pr-4 py-2.5 border border-slate-200 rounded-xl text-sm bg-white focus:ring-2 focus:ring-brand-blue outline-none"/>
                                        </div>
                                    </div>

                                    <div className="flex gap-2 flex-wrap">
                                        {['all', 'New', 'Contacted', 'Resolved', 'Lost'].map((status) => (
                                            <button key={status} onClick={() => setChatStatusFilter(status)} className={`px-4 py-2 rounded-full text-xs font-bold transition-all ${chatStatusFilter === status ? 'bg-brand-dark text-white' : 'bg-white border border-slate-200 text-slate-600 hover:border-brand-blue'}`}>{status === 'all' ? 'All enquiries' : status}</button>
                                        ))}
                                    </div>

                                    <div className="grid grid-cols-1 xl:grid-cols-[1fr_380px] gap-6">
                                        <div className="bg-white rounded-[2rem] border border-slate-200 shadow-sm overflow-hidden">
                                            <div className="divide-y divide-slate-100">
                                                {filteredChatFollowups.map((followup) => (
                                                    <button key={followup.id} onClick={() => { setSelectedChatFollowup(followup); setChatResponse(followup.response || ''); }} className={`w-full text-left p-5 sm:p-6 hover:bg-slate-50 transition-colors ${selectedChatFollowup?.id === followup.id ? 'bg-blue-50/60' : ''}`}>
                                                        <div className="flex items-start justify-between gap-4">
                                                            <div className="min-w-0">
                                                                <div className="flex items-center gap-2 mb-1">
                                                                    <h3 className="font-extrabold text-slate-900 truncate">{followup.name}</h3>
                                                                    {followup.priority === 'High' && <span className="flex items-center gap-1 text-[10px] font-bold uppercase text-red-600 bg-red-50 px-2 py-1 rounded-full"><AlertCircle size={10}/> Urgent</span>}
                                                                </div>
                                                                <p className="text-xs text-brand-blue font-bold">{followup.email}</p>
                                                                <p className="text-sm text-slate-600 mt-3 line-clamp-2">{followup.enquiry}</p>
                                                            </div>
                                                            <div className="shrink-0 text-right">
                                                                <span className={`text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-1.5 rounded-lg ${(followup.status || 'New') === 'Resolved' ? 'bg-emerald-100 text-emerald-700' : (followup.status || 'New') === 'Contacted' ? 'bg-blue-100 text-blue-700' : 'bg-amber-100 text-amber-700'}`}>{followup.status || 'New'}</span>
                                                                <p className="text-[10px] text-slate-400 mt-2">{followup.createdAt?.seconds ? new Date(followup.createdAt.seconds * 1000).toLocaleString() : 'Recent'}</p>
                                                            </div>
                                                        </div>
                                                    </button>
                                                ))}
                                                {filteredChatFollowups.length === 0 && (
                                                    <div className="p-16 text-center">
                                                        <MessageSquare size={38} className="mx-auto text-slate-300 mb-3"/>
                                                        <p className="font-bold text-slate-500">No chatbot follow-ups found</p>
                                                    </div>
                                                )}
                                            </div>
                                        </div>

                                        <div className="bg-white rounded-[2rem] border border-slate-200 shadow-sm p-5 sm:p-6 xl:sticky xl:top-28 h-fit">
                                            {selectedChatFollowup ? (
                                                <div className="space-y-5">
                                                    <div>
                                                        <p className="text-[10px] font-extrabold uppercase tracking-wider text-brand-blue mb-2">Selected enquiry</p>
                                                        <h3 className="text-xl font-extrabold text-slate-900">{selectedChatFollowup.name}</h3>
                                                        <a href={`mailto:${selectedChatFollowup.email}`} className="text-sm text-brand-blue hover:underline">{selectedChatFollowup.email}</a>
                                                    </div>
                                                    <div className="bg-slate-50 rounded-xl p-4 border border-slate-100">
                                                        <p className="text-xs font-bold text-slate-500 mb-2">Customer inquiry</p>
                                                        <p className="text-sm text-slate-700 whitespace-pre-wrap leading-relaxed">{selectedChatFollowup.enquiry}</p>
                                                    </div>
                                                    <div className="grid grid-cols-2 gap-3">
                                                        <div className="bg-slate-50 rounded-xl p-3"><p className="text-[9px] uppercase text-slate-400 font-bold">Status</p><select value={selectedChatFollowup.status || 'New'} onChange={(e) => updateChatFollowup(selectedChatFollowup.id, { status: e.target.value })} className="mt-1 w-full bg-transparent text-xs font-bold text-slate-700 outline-none"><option>New</option><option>Contacted</option><option>Resolved</option><option>Lost</option></select></div>
                                                        <div className="bg-slate-50 rounded-xl p-3"><p className="text-[9px] uppercase text-slate-400 font-bold">Priority</p><select value={selectedChatFollowup.priority || 'Normal'} onChange={(e) => updateChatFollowup(selectedChatFollowup.id, { priority: e.target.value })} className="mt-1 w-full bg-transparent text-xs font-bold text-slate-700 outline-none"><option>Normal</option><option>High</option></select></div>
                                                    </div>
                                                    <div>
                                                        <label className="block text-xs font-bold text-slate-600 mb-2">Internal sales response</label>
                                                        <textarea value={chatResponse} onChange={(e) => setChatResponse(e.target.value)} rows={5} placeholder="Record the response or next action..." className="w-full resize-none border border-slate-200 rounded-xl p-3 text-sm outline-none focus:ring-2 focus:ring-brand-blue/20 focus:border-brand-blue"/>
                                                        {selectedChatFollowup.response && <p className="text-[10px] text-slate-400 mt-2">Last saved: {selectedChatFollowup.respondedBy || 'Admin'}</p>}
                                                    </div>
                                                    <button onClick={saveChatResponse} className="w-full py-3 rounded-xl bg-brand-blue text-white text-sm font-bold flex items-center justify-center gap-2 hover:bg-brand-blueHover transition-colors"><Send size={16}/> Save response</button>
                                                </div>
                                            ) : (
                                                <div className="py-16 text-center text-slate-400">
                                                    <Inbox size={38} className="mx-auto mb-3"/>
                                                    <p className="text-sm font-bold">Select an enquiry to review</p>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* ORDERS TAB */}
                            {activeTab === 'orders' && (
                                <div className="space-y-6 animate-in fade-in">
                                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-2">
                                        <h2 className="text-3xl font-extrabold text-slate-900">Order Management</h2>
                                        <button onClick={exportOrders} className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-bold flex items-center gap-2 shadow-sm">
                                            <Download size={16}/> Export CSV
                                        </button>
                                    </div>
                                    <div className="flex flex-wrap gap-3 items-center">
                                        <div className="flex gap-2 flex-wrap">
                                            {['all', 'pending', 'processing', 'completed', 'cancelled'].map(status => (
                                                <button key={status} onClick={() => { setOrderStatusFilter(status); setOrderCurrentPage(1); }} className={`px-4 py-2 rounded-full text-sm font-bold transition-all ${orderStatusFilter === status ? 'bg-brand-dark text-white shadow-md' : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'}`}>{status === 'all' ? 'All Orders' : status.charAt(0).toUpperCase() + status.slice(1)}</button>
                                            ))}
                                        </div>
                                        <div className="relative ml-auto">
                                            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"/>
                                            <input type="text" placeholder="Search by ID, name, email..." value={orderSearchTerm} onChange={(e) => { setOrderSearchTerm(e.target.value); setOrderCurrentPage(1); }} className="pl-10 pr-4 py-2 border border-slate-200 rounded-xl text-sm w-64 bg-white focus:ring-2 focus:ring-brand-blue outline-none"/>
                                        </div>
                                    </div>
                                    <div className="bg-white rounded-[2rem] border border-slate-200 shadow-sm overflow-hidden">
                                        <div className="overflow-x-auto">
                                            <table className="w-full text-left border-collapse min-w-[800px]">
                                                <thead><tr className="bg-slate-50 text-slate-500 text-[10px] uppercase tracking-widest border-b border-slate-200"><th className="p-6 font-bold">Order ID & Date</th><th className="p-6 font-bold">Customer</th><th className="p-6 font-bold">Amount & Payment</th><th className="p-6 font-bold">Fulfillment</th><th className="p-6 font-bold text-right">Action</th></tr></thead>
                                                <tbody className="divide-y divide-slate-100">
                                                    {paginatedOrders.map(order => {
                                                        const stat = order.fulfillmentStatus || order.status || 'pending';
                                                        return (
                                                        <tr key={order.id} className="hover:bg-slate-50 transition-colors">
                                                            <td className="p-6"><p className="font-bold text-slate-900 text-sm">#{order.id.slice(-6).toUpperCase()}</p><p className="text-xs text-slate-500 mt-1 flex items-center gap-1"><Clock size={12}/> {order.createdAt?.seconds ? new Date(order.createdAt.seconds*1000).toLocaleDateString() : 'Recent'}</p></td>
                                                            <td className="p-6"><p className="font-bold text-slate-800 text-sm">{order.userName || order.customerName}</p><p className="text-xs text-slate-500 mt-0.5">{order.contact || order.customerPhone}</p></td>
                                                            <td className="p-6"><div className="font-extrabold text-brand-dark text-sm">₦{(order.total || order.totalAmount || 0).toLocaleString()}</div><div className={`text-[10px] font-bold uppercase mt-1 ${(order.paymentStatus || order.status) === 'Paid' ? 'text-emerald-600' : 'text-amber-500'}`}>{order.paymentStatus || order.status || 'PENDING'}</div></td>
                                                            <td className="p-6"><span className={`text-[10px] font-extrabold uppercase tracking-wider px-3 py-1.5 rounded-lg ${stat.toLowerCase() === 'completed' ? 'bg-emerald-100 text-emerald-700' : stat.toLowerCase() === 'processing' ? 'bg-blue-100 text-blue-700' : stat.toLowerCase() === 'cancelled' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'}`}>{stat}</span></td>
                                                            <td className="p-6 text-right"><button onClick={() => setSelectedOrder(order)} className="px-4 py-2 bg-white border border-slate-200 text-slate-700 font-bold text-xs rounded-xl shadow-sm hover:border-brand-blue hover:text-brand-blue transition-colors">Manage</button></td>
                                                        </tr>
                                                    )})}
                                                    {paginatedOrders.length === 0 && (<tr><td colSpan="5" className="p-16 text-center text-slate-500 font-medium">No orders found.</td></tr>)}
                                                </tbody>
                                            </table>
                                        </div>
                                    </div>
                                    <Pagination currentPage={orderCurrentPage} totalPages={totalOrderPages} onPageChange={setOrderCurrentPage} />
                                </div>
                            )}

                            {/* CUSTOMERS TAB */}
                            {activeTab === 'customers' && (
                                <div className="space-y-6 animate-in fade-in">
                                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
                                        <h2 className="text-3xl font-extrabold text-slate-900">Customer Directory</h2>
                                        <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
                                            <label className="sr-only" htmlFor="customer-segment">Filter customers</label>
                                            <select id="customer-segment" value={customerSegment} onChange={(e) => { setCustomerSegment(e.target.value); setCustomerCurrentPage(1); }} className="px-3 py-2.5 border border-slate-200 rounded-xl text-sm bg-white focus:ring-2 focus:ring-brand-blue outline-none">
                                                <option value="all">All contacts</option>
                                                <option value="registered">Registered users</option>
                                                <option value="buyers">Store customers</option>
                                                <option value="leads">Website leads</option>
                                                <option value="chat">Chat follow-ups</option>
                                            </select>
                                            <label className="relative w-full sm:w-72">
                                                <span className="sr-only">Search customers</span>
                                                <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"/>
                                                <input
                                                    type="search"
                                                    placeholder="Search customers..."
                                                    value={customerSearchTerm}
                                                    onChange={(e) => { setCustomerSearchTerm(e.target.value); setCustomerCurrentPage(1); }}
                                                    className="w-full pl-10 pr-4 py-2.5 border border-slate-200 rounded-xl text-sm bg-white focus:ring-2 focus:ring-brand-blue outline-none"
                                                />
                                            </label>
                                            <button onClick={exportCustomers} className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-bold flex items-center justify-center gap-2 shadow-sm"><Download size={16}/> Export CSV</button>
                                        </div>
                                    </div>
                                    <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
                                        <div className="bg-white rounded-2xl border border-slate-200 p-4"><p className="text-xs uppercase tracking-wider font-bold text-slate-500">Contacts</p><p className="text-2xl font-extrabold text-brand-dark mt-1">{customers.length}</p></div>
                                        <div className="bg-white rounded-2xl border border-slate-200 p-4"><p className="text-xs uppercase tracking-wider font-bold text-slate-500">Registered</p><p className="text-2xl font-extrabold text-brand-dark mt-1">{customers.filter((customer) => customer.registered).length}</p></div>
                                        <div className="bg-white rounded-2xl border border-slate-200 p-4"><p className="text-xs uppercase tracking-wider font-bold text-slate-500">Store customers</p><p className="text-2xl font-extrabold text-brand-dark mt-1">{customers.filter((customer) => customer.orderCount > 0).length}</p></div>
                                        <div className="bg-white rounded-2xl border border-slate-200 p-4"><p className="text-xs uppercase tracking-wider font-bold text-slate-500">Filtered results</p><p className="text-2xl font-extrabold text-brand-dark mt-1">{filteredCustomers.length}</p></div>
                                    </div>
                                    <p className="text-xs text-slate-500">Marketing consent is managed separately in Brevo. These CRM records are not automatically added to mailing lists.</p>
                                    <div className="bg-white rounded-[2rem] border border-slate-200 shadow-sm overflow-hidden">
                                        <div className="overflow-x-auto">
                                            <table className="w-full text-left border-collapse min-w-[700px]">
                                                <thead><tr className="bg-slate-50 text-slate-500 text-[10px] uppercase tracking-widest border-b border-slate-200"><th className="p-6 font-bold">Contact Name</th><th className="p-6 font-bold">Email Address</th><th className="p-6 font-bold">Phone Number</th><th className="p-6 font-bold">Origin</th><th className="p-6 font-bold">Orders</th><th className="p-6 font-bold text-right">Profile</th></tr></thead>
                                                <tbody className="divide-y divide-slate-100">
                                                    {paginatedCustomers.map((c, i) => (
                                                        <tr key={i} className="hover:bg-slate-50 transition-colors cursor-pointer" onClick={() => setSelectedCustomer(c)}>
                                                            <td className="p-6 font-extrabold text-slate-900 text-sm flex items-center gap-3"><div className="w-8 h-8 rounded-full bg-brand-blue/10 text-brand-blue flex items-center justify-center font-bold shrink-0">{c.name?.charAt(0) || 'U'}</div><span className="truncate">{c.name}</span></td>
                                                            <td className="p-6 font-medium text-slate-600 text-sm">{c.email}</td>
                                                            <td className="p-6 font-medium text-slate-600 text-sm">{c.phone || 'N/A'}</td>
                                                            <td className="p-6"><span className="text-[10px] font-bold uppercase tracking-wider bg-slate-100 text-slate-600 px-3 py-1.5 rounded-lg">{c.source}</span></td>
                                                            <td className="p-6 text-sm text-slate-600">{c.orderCount}{c.paidTotal > 0 && <span className="block text-xs text-slate-500">₦{c.paidTotal.toLocaleString()} paid</span>}</td>
                                                            <td className="p-6 text-right"><button className="text-brand-blue font-bold text-xs hover:underline">View CRM</button></td>
                                                        </tr>
                                                    ))}
                                                    {paginatedCustomers.length === 0 && (<tr><td colSpan="6" className="p-16 text-center text-slate-500 font-medium">No customer profiles match this filter.</td></tr>)}
                                                </tbody>
                                            </table>
                                        </div>
                                    </div>
                                    <Pagination currentPage={customerCurrentPage} totalPages={totalCustomerPages} onPageChange={setCustomerCurrentPage} />
                                </div>
                            )}

                        </main>
                    </div>
                    
                    <OrderDetailsModal 
                        order={selectedOrder} 
                        isSuperAdmin={isSuperAdmin}
                        onClose={() => setSelectedOrder(null)} 
                        onUpdateStatus={updateOrderStatus} 
                        onUpdatePaymentStatus={updatePaymentStatus}
                        onDeleteOrder={handleDeleteOrder} 
                    />
                    
                    <CustomerProfileModal 
                        customer={selectedCustomer} 
                        orders={orders.filter(o => (o.email || o.customerEmail)?.toLowerCase() === selectedCustomer?.email?.toLowerCase())}
                        notes={allNotes.filter(n => n.email === selectedCustomer?.email?.toLowerCase())}
                        onClose={() => setSelectedCustomer(null)}
                        onAddNote={handleAddNote}
                    />

                    {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
                    <GlobalFooter />
                </div>
            );
        }

        const root = createRoot(document.getElementById('root'));
        root.render(<App />);
    
