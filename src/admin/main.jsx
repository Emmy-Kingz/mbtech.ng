import React, { useState, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
        import { 
            LayoutDashboard, Store as StoreIcon, Calendar as Event, FileText as Info, 
            BookOpen as Course, Users, Settings, Plus, Edit, Trash2 as Delete, X as Close, 
            LogOut, Lock, Check, RefreshCcw as Sync, MapPin as Location, Phone, Mail, ShieldAlert,
            Loader2, Briefcase, Download, UploadCloud, Search, Eye
        } from 'lucide-react';
import Papa from 'papaparse';
import { onAuthStateChanged, signInWithPopup, GoogleAuthProvider, signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { queuePublication } from '../lib/campaignQueue.js';
import { collection, onSnapshot, addDoc, updateDoc, deleteDoc, doc, serverTimestamp, writeBatch, Timestamp } from 'firebase/firestore';
import { auth, db } from '../lib/firebase.js';
import { APP_ID } from '../lib/config.js';
import { isAdminUser } from '../lib/adminAuth.js';
import { csvCell, normalizeProductImage, productImageUrl, categoryFallbackImage } from '../lib/utils.js';
import '../styles/admin.css';

const appId = APP_ID;

// --- COMPONENTS ---
        function AnimatedCounter({ target, suffix = '' }) {
            const [count, setCount] = useState(0);
            
            useEffect(() => {
                let start = 0;
                if (target === 0) return;
                
                const duration = 1500; 
                const interval = Math.max(30, duration / target);
                
                const timer = setInterval(() => {
                    start += 1;
                    setCount(start);
                    if (start >= target) clearInterval(timer);
                }, interval);
                
                return () => clearInterval(timer);
            }, [target]);

            return <span>{count}{suffix}</span>;
        }

        function Toast({ message, type, onClose }) {
            useEffect(() => { const timer = setTimeout(onClose, 3500); return () => clearTimeout(timer); }, [onClose]);
            const bgClass = type === 'success' ? 'bg-emerald-500' : type === 'error' ? 'bg-red-500' : 'bg-slate-800';
            return (
                <div className="fixed bottom-6 right-6 z-[80] animate-[slideUp_0.3s_ease-out]">
                    <div className={bgClass + " text-white px-6 py-3 rounded-xl shadow-lg flex items-center gap-3 font-bold"}>
                        {type === 'success' ? <Check size={18}/> : type === 'error' ? <ShieldAlert size={18}/> : <Info size={18}/>}
                        {message}
                    </div>
                </div>
            );
        }

        function Modal({ isOpen, onClose, title, children, maxWidth = "max-w-xl" }) {
            if (!isOpen) return null;
            return (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 modal-overlay bg-slate-900/60 backdrop-blur-sm">
                    <div className={"bg-white rounded-2xl shadow-xl w-full max-h-[90vh] flex flex-col modal-content " + maxWidth}>
                        <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50 rounded-t-2xl">
                            <h3 className="text-lg font-bold text-slate-800">{title}</h3>
                            <button type="button" onClick={onClose} className="text-slate-400 hover:text-slate-600 transition-colors p-1 rounded-lg hover:bg-slate-200">
                                <Close size={20} />
                            </button>
                        </div>
                        <div className="p-6 overflow-y-auto hide-scrollbar flex-1">
                            {children}
                        </div>
                    </div>
                </div>
            );
        }

        function GlobalFooter() {
            return (
                <footer className="bg-slate-900 text-white pt-16 pb-8 mt-auto w-full z-10 border-t border-slate-800">
                    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-4 gap-8 mb-12">
                        <div>
                            <img src="logo.png" alt="MBTECH Logo" className="h-10 mb-4 object-contain" onError={(e)=>{e.target.style.display='none'}}/>
                            <p className="text-slate-400 mb-4 text-sm leading-relaxed">
                                Empowering Africa through innovative technology solutions, digital skills training, and sustainable energy.
                            </p>
                            <div className="flex space-x-4">
                                <a href="https://facebook.com/mbtech.ng" target="_blank" rel="noopener noreferrer" className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center text-slate-400 hover:bg-brand-500 hover:text-white transition-colors">f</a>
                                <a href="https://x.com/mbtech_ng" target="_blank" rel="noopener noreferrer" className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center text-slate-400 hover:bg-brand-500 hover:text-white transition-colors">𝕏</a>
                                <a href="https://linkedin.com/company/mbtech-ng" target="_blank" rel="noopener noreferrer" className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center text-slate-400 hover:bg-brand-500 hover:text-white transition-colors">in</a>
                            </div>
                        </div>
                        <div>
                            <h4 className="text-lg font-bold mb-4 text-white">Quick Links</h4>
                            <ul className="space-y-2 text-sm text-slate-400">
                                <li><a href="https://mbtech.com.ng/#home" className="hover:text-brand-500 transition-colors">Home</a></li>
                                <li><a href="https://mbtech.com.ng/#courses" className="hover:text-brand-500 transition-colors">Academy</a></li>
                                <li><a href="https://mbtech.com.ng/#store" className="hover:text-brand-500 transition-colors">Tech Store</a></li>
                                <li><a href="https://mbtech.com.ng/#info" className="hover:text-brand-500 transition-colors">Updates & Info</a></li>
                                <li><a href="https://mbtech.com.ng/#connect" className="hover:text-brand-500 transition-colors">Connect Platform</a></li>
                            </ul>
                        </div>
                        <div>
                            <h4 className="text-lg font-bold mb-4 text-white">Our Services</h4>
                            <ul className="space-y-2 text-sm text-slate-400">
                                <li><span className="hover:text-brand-500 transition-colors cursor-default">Digital Skills Training</span></li>
                                <li><span className="hover:text-brand-500 transition-colors cursor-default">Software Development</span></li>
                                <li><span className="hover:text-brand-500 transition-colors cursor-default">Solar Installation</span></li>
                                <li><span className="hover:text-brand-500 transition-colors cursor-default">Tech Consultancy</span></li>
                            </ul>
                        </div>
                        <div>
                            <h4 className="text-lg font-bold mb-4 text-white">Contact Us</h4>
                            <ul className="space-y-4 text-sm text-slate-400">
                                <li className="flex items-start">
                                    <span className="mr-3 mt-0.5 text-brand-500"><Location size={16} /></span>
                                    <span>Lagos, Nigeria</span>
                                </li>
                                <li className="flex items-center">
                                    <span className="mr-3 text-brand-500"><Phone size={16} /></span>
                                    <span>+234 708 467 2771</span>
                                </li>
                                <li className="flex items-center">
                                    <span className="mr-3 text-brand-500"><Mail size={16} /></span>
                                    <a href="mailto:mesobest.technology.org@gmail.com" className="hover:text-brand-500 transition-colors">support@mbtech.ng</a>
                                </li>
                            </ul>
                        </div>
                    </div>
                    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 border-t border-slate-800 pt-8 text-center text-slate-500 text-sm font-medium">
                        <p>&copy; {new Date().getFullYear()} Mesobest Technology. All rights reserved. | Secured Workspace</p>
                    </div>
                </footer>
            );
        }

        // --- MAIN APP COMPONENT ---
        function App() {
            const [hasAdminAccess, setHasAdminAccess] = useState(false);
            const [showLoginForm, setShowLoginForm] = useState(false);
            const [email, setEmail] = useState('');
            const [password, setPassword] = useState('');
            const [authError, setAuthError] = useState('');
            const [activeTab, setActiveTab] = useState('dashboard');
            const [toast, setToast] = useState(null);
            const [adminSearch, setAdminSearch] = useState('');
            
            // Data State
            const [data, setData] = useState({ courses: [], store: [], info: [], connect: [], events: [], gigs: [] });
            const [syncProgress, setSyncProgress] = useState(0);
            const [isSyncing, setIsSyncing] = useState(true);
            const [isAuthenticating, setIsAuthenticating] = useState(false);
            
            // Modal States
            const [currentItem, setCurrentItem] = useState(null);
            const [isCourseModalOpen, setCourseModalOpen] = useState(false);
            const [isStoreModalOpen, setStoreModalOpen] = useState(false);
            const [isEventModalOpen, setEventModalOpen] = useState(false);
            const [isInfoModalOpen, setInfoModalOpen] = useState(false);
            const [isGigModalOpen, setGigModalOpen] = useState(false);
            const [isSettingsModalOpen, setSettingsModalOpen] = useState(false);
            const [selectedLead, setSelectedLead] = useState(null);
            const [isConsentModalOpen, setConsentModalOpen] = useState(false);
            const [consentDate, setConsentDate] = useState('');
            const [consentEvidence, setConsentEvidence] = useState('');
            const [consentNote, setConsentNote] = useState('');
            const [storeImageSource, setStoreImageSource] = useState('shortcut');

            // Refs for CSV uploads
            const storeFileInput = React.useRef(null);
            const gigsFileInput = React.useRef(null);

            // Restore an existing admin session on refresh; otherwise fall back to anonymous (public stats only).
            useEffect(() => {
                return onAuthStateChanged(auth, async (u) => {
                    if (!u) {
                        setHasAdminAccess(false);
                        return;
                    }
                    setHasAdminAccess(await isAdminUser(u));
                });
            }, []);

            // Fetch Realtime Data from Firestore
            useEffect(() => {
                if (!hasAdminAccess) {
                    setSyncProgress(0);
                    setIsSyncing(false);
                    return undefined;
                }
                const unsubscribes = [];
                let loadedCount = 0;
                const totalCollections = 6;

                const getCollectionPath = (tab) => {
                    const map = {
                        'store': 'mbtech_products',
                        'events': 'mbtech_events',
                        'info': 'mbtech_updates',
                        'courses': 'mbtech_courses',
                        'connect': 'mbtech_connect_leads',
                        'gigs': 'mbtech_gigs'
                    };
                    return map[tab];
                };

                const tabs = ['store', 'events', 'info', 'courses', 'connect', 'gigs'];
                
                tabs.forEach(tab => {
                    const colPath = getCollectionPath(tab);
                    const q = collection(db, 'artifacts', appId, 'public', 'data', colPath);
                    
                    const unsub = onSnapshot(q, (snapshot) => {
                        const arr = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
                        arr.sort((a,b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
                        setData(prev => ({ ...prev, [tab]: arr }));
                        
                        if (loadedCount < totalCollections) {
                            loadedCount++;
                            setSyncProgress(Math.floor((loadedCount / totalCollections) * 100));
                            if (loadedCount === totalCollections) setIsSyncing(false);
                        }
                    }, (error) => {
                        console.warn(`Error loading ${tab}:`, error);
                        if (loadedCount < totalCollections) {
                            loadedCount++;
                            setSyncProgress(Math.floor((loadedCount / totalCollections) * 100));
                            if (loadedCount === totalCollections) setIsSyncing(false);
                        }
                    });
                    unsubscribes.push(unsub);
                });

                const timeoutId = setTimeout(() => { setIsSyncing(false); setSyncProgress(100); }, 8000);

                return () => {
                    unsubscribes.forEach(u => u());
                    clearTimeout(timeoutId);
                };
            }, [hasAdminAccess]);

            // Google Login specific to Admin Email
            const handleGoogleLogin = async () => {
                setIsAuthenticating(true);
                setAuthError('');
                try {
                    const provider = new GoogleAuthProvider();
                    provider.setCustomParameters({ prompt: 'select_account' });
                    const result = await signInWithPopup(auth, provider);
                    if (await isAdminUser(result.user)) {
                        setHasAdminAccess(true);
                        setShowLoginForm(false);
                        setAuthError('');
                    } else {
                        setAuthError(`Unauthorized account (${result.user.email}). Ask the owner to add you to the admins list.`);
                        await signOut(auth);
                    }
                } catch (err) {
                    console.error("Google Auth Error:", err);
                    if (err.code === 'auth/unauthorized-domain') {
                        setAuthError('Error: This domain is not authorized. Add it in Firebase Console -> Auth -> Settings -> Authorized domains.');
                    } else if (err.code === 'auth/operation-not-supported-in-this-environment') {
                        setAuthError('Error: Cannot run Google Login on file://. Please use a local web server.');
                    } else if (err.code === 'auth/popup-closed-by-user') {
                        setAuthError('Sign-in cancelled. The popup was closed before finishing.');
                    } else if (err.code === 'auth/popup-blocked') {
                         setAuthError('Error: Popup blocked by browser. Please allow popups for this site.');
                    } else {
                        setAuthError(err.message.replace('Firebase: ', ''));
                    }
                }
                setIsAuthenticating(false);
            };

            const handleEmailLogin = async (e) => {
                e.preventDefault();
                setIsAuthenticating(true);
                setAuthError('');
                
                try {
                    const result = await signInWithEmailAndPassword(auth, email, password);
                    if (await isAdminUser(result.user)) {
                        setHasAdminAccess(true);
                        setShowLoginForm(false);
                        setAuthError('');
                    } else {
                        setAuthError(`Unauthorized account (${result.user.email}). Ask the owner to add you to the admins list.`);
                        await signOut(auth);
                    }
                } catch (err) {
                    console.error("Email Auth Error:", err);
                    if (err.code === 'auth/invalid-credential' || err.code === 'auth/wrong-password' || err.code === 'auth/user-not-found') {
                        setAuthError('Invalid email or password.');
                    } else {
                        setAuthError(err.message.replace('Firebase: ', ''));
                    }
                }
                setIsAuthenticating(false);
            };

            const handleLogout = async () => {
                await signOut(auth);
                setHasAdminAccess(false); 
                setShowLoginForm(false); 
                setEmail(''); 
                setPassword(''); 
            };

            const showToast = (message, type = 'success') => setToast({ message, type });

            const filterAdminItems = (items, fields) => {
                const term = adminSearch.trim().toLowerCase();
                if (!term) return items;
                return items.filter((item) => fields.some((field) => String(item[field] ?? '').toLowerCase().includes(term)));
            };
            const filteredStore = filterAdminItems(data.store, ['name', 'category', 'type']);
            const filteredGigs = filterAdminItems(data.gigs, ['title', 'type', 'location', 'status']);
            const filteredEvents = filterAdminItems(data.events, ['title', 'location', 'status', 'date']);
            const filteredInfo = filterAdminItems(data.info, ['title', 'category', 'excerpt', 'author']);
            const filteredCourses = filterAdminItems(data.courses, ['title', 'category', 'duration', 'level']);
            const filteredLeads = filterAdminItems(data.connect, ['name', 'email', 'phone', 'status', 'skill', 'opportunity']);

            // Universal CRUD Handler
            const handleSave = async (e, tabName, setModalOpen, extraData = {}) => {
                e.preventDefault();
                const formData = new FormData(e.target);
                const payload = Object.fromEntries(formData.entries());
                Object.assign(payload, extraData);
                if (tabName === 'store') {
                    const source = formData.get('imageSource');
                    const rawImage = String(payload.image || '').trim();
                    if (!rawImage) payload.image = '';
                    else if (source === 'url') {
                        payload.image = /^https?:\/\//i.test(rawImage) ? rawImage : '';
                    } else {
                        payload.image = normalizeProductImage(rawImage);
                    }
                    delete payload.imageSource;
                }
                
                if (payload.price) payload.price = parseFloat(payload.price);
                if (payload.oldPrice) payload.oldPrice = parseFloat(payload.oldPrice);
                if (payload.stock) payload.stock = parseInt(payload.stock);

                // Explicitly handle the 'featured' checkbox boolean for the store
                if (tabName === 'store') {
                    payload.featured = formData.get('featured') === 'on';
                }
                
                // Parse rate for gigs if provided, otherwise clean it up
                if (tabName === 'gigs') {
                    if (payload.rate) payload.rate = parseFloat(payload.rate);
                    else delete payload.rate;
                }

                if (tabName === 'courses' && payload.curriculumRaw) {
                    payload.curriculum = payload.curriculumRaw.split('\n').map(s => s.trim()).filter(s => s);
                    delete payload.curriculumRaw;
                }

                const map = {
                    'store': 'mbtech_products',
                    'events': 'mbtech_events',
                    'info': 'mbtech_updates',
                    'courses': 'mbtech_courses',
                    'gigs': 'mbtech_gigs'
                };
                const colPath = map[tabName];

                try {
                    if (currentItem && currentItem.id) {
                        const docRef = doc(db, 'artifacts', appId, 'public', 'data', colPath, currentItem.id);
                        await updateDoc(docRef, payload);
                        await queuePublication(tabName, currentItem.id, currentItem, {...currentItem, ...payload}).catch(() => {
                            console.warn('Publication saved; email draft queue unavailable.');
                        });
                        showToast(tabName.charAt(0).toUpperCase() + tabName.slice(1) + ' successfully updated!');
                    } else {
                        payload.createdAt = serverTimestamp();
                        const created = await addDoc(collection(db, 'artifacts', appId, 'public', 'data', colPath), payload);
                        await queuePublication(tabName, created.id, null, payload).catch(() => {
                            console.warn('Publication saved; email draft queue unavailable.');
                        });
                        showToast('New item added to ' + tabName + '!');
                    }
                    setModalOpen(false);
                    setCurrentItem(null);
                } catch (error) {
                    showToast(error.message, 'error');
                }
            };

            const handleDelete = async (tabName, id) => {
                if (window.confirm('⚠️ Are you sure you want to permanently delete this item? This action cannot be undone.')) {
                    const map = {
                        'store': 'mbtech_products',
                        'events': 'mbtech_events',
                        'info': 'mbtech_updates',
                        'courses': 'mbtech_courses',
                        'connect': 'mbtech_connect_leads',
                        'gigs': 'mbtech_gigs'
                    };
                    try {
                        const record = tabName === 'connect' ? data.connect.find(item => item.id === id) : null;
                        const ref = doc(db, 'artifacts', appId, 'public', 'data', map[tabName], id);
                        if (record?.marketingOptIn === true && record.email) {
                            const batch = writeBatch(db);
                            batch.set(doc(collection(db, 'artifacts', appId, 'public', 'data', 'mbtech_email_jobs')), {
                                type: 'contact-remove', sourceId: id, targetEmail: record.email.trim().toLowerCase(),
                                title: 'Remove deleted lead from opt-in list', status: 'queued', createdAt: serverTimestamp(),
                            });
                            batch.delete(ref);
                            await batch.commit();
                        } else {
                            await deleteDoc(ref);
                        }
                        showToast('Item deleted successfully.');
                    } catch (error) {
                        showToast(error.message, 'error');
                    }
                }
            };

            const handleLeadStatus = async (leadId, status) => {
                try {
                    await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'mbtech_connect_leads', leadId), { status });
                    showToast(`Lead moved to ${status}`);
                } catch (error) {
                    showToast(error.message, 'error');
                }
            };

            const handleVerifyLegacyConsent = async (event) => {
                event.preventDefault();
                if (!selectedLead?.email || !consentDate || !consentEvidence) return showToast('Add the consent date and evidence type.', 'error');
                if (consentNote.trim().length < 5) return showToast('Describe where the consent record can be verified.', 'error');
                const date = new Date(`${consentDate}T00:00:00.000Z`);
                if (!Number.isFinite(date.getTime()) || date.getTime() > Date.now()) return showToast('Enter a valid consent date that is not in the future.', 'error');
                try {
                    await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'mbtech_connect_leads', selectedLead.id), {
                        marketingOptIn: true,
                        marketingConsentAt: Timestamp.fromDate(date),
                        marketingConsentSource: 'legacy-verified',
                        marketingConsentEvidence: `${consentEvidence}: ${consentNote.trim()}`,
                        marketingConsentVerifiedBy: auth.currentUser?.email || 'authorized administrator',
                    });
                    setConsentModalOpen(false);
                    setConsentDate(''); setConsentEvidence(''); setConsentNote('');
                    showToast('Verified consent recorded. The worker will request Brevo double opt-in.');
                } catch (error) {
                    showToast(error.message, 'error');
                }
            };

            const openModal = (item, setModalOpen, tabName = '') => {
                setCurrentItem(item);
                if (tabName === 'store') {
                    setStoreImageSource(/^https?:\/\//i.test(String(item?.image || '').trim()) ? 'url' : 'shortcut');
                }
                setModalOpen(true);
            };

            // Export Leads Logic
            const handleExportLeads = () => {
                if (data.connect.length === 0) return showToast('No leads to export', 'info');
                
                const csvData = data.connect.map(lead => ({
                    Date: lead.createdAt?.seconds ? new Date(lead.createdAt.seconds * 1000).toLocaleDateString() : 'Recent',
                    Name: csvCell(lead.name),
                    Email: csvCell(lead.email),
                    Phone: csvCell(lead.phone),
                    Status: csvCell(lead.status),
                    Skill: csvCell(lead.skill),
                    Opportunity: csvCell(lead.opportunity || 'General')
                }));

                const csv = Papa.unparse(csvData);
                const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
                const link = document.createElement('a');
                link.href = URL.createObjectURL(blob);
                link.download = `mbtech_leads_${new Date().toISOString().split('T')[0]}.csv`;
                link.click();
                showToast('Leads exported successfully!');
            };

            // CSV Bulk Import Logic
            const handleCSVImport = (e, tabName) => {
                const file = e.target.files[0];
                if (!file) return;

                Papa.parse(file, {
                    header: true,
                    skipEmptyLines: true,
                    complete: async (results) => {
                        const rows = results.data;
                        if (rows.length === 0) return showToast('CSV file is empty', 'error');
                        
                        let count = 0;
                        const colPath = tabName === 'store' ? 'mbtech_products' : 'mbtech_gigs';
                        showToast(`Importing ${rows.length} items to ${tabName}...`, 'info');

                        try {
                            for (const row of rows) {
                                let payload = { ...row, createdAt: serverTimestamp() };
                                
                                // Clean up and cast types based on tab context
                                if (tabName === 'store') {
                                    if (payload.price) payload.price = parseFloat(payload.price);
                                    if (payload.stock) payload.stock = parseInt(payload.stock);
                                    payload.featured = String(payload.featured).toLowerCase() === 'true';
                                } else if (tabName === 'gigs') {
                                    if (payload.rate) payload.rate = parseFloat(payload.rate);
                                }

                                await addDoc(collection(db, 'artifacts', appId, 'public', 'data', colPath), payload);
                                count++;
                            }
                            showToast(`Successfully imported ${count} items!`);
                        } catch (error) {
                            console.error("Import error:", error);
                            showToast(`Import failed: ${error.message}`, 'error');
                        }
                        e.target.value = null; // reset input
                    },
                    error: (error) => {
                        showToast(`Error reading CSV: ${error.message}`, 'error');
                    }
                });
            };

            const ProgressBar = () => {
                if (!isSyncing) return null;
                return (
                    <div className="w-full bg-slate-100 h-1 overflow-hidden z-40 relative">
                        <div className="bg-brand-500 h-full transition-all duration-300 ease-out" style={{ width: syncProgress + '%' }}></div>
                    </div>
                );
            };

            const activeEventsCount = data.events.filter(e => e.status === 'Active').length;
            const activeGigsCount = data.gigs.filter(g => g.status === 'Active').length;
            
            const dashboardStats = [
                { label: 'Products in Store', val: data.store.length, icon: StoreIcon, color: 'text-emerald-600', bg: 'bg-emerald-50' },
                { label: 'Blog Updates', val: data.info.length, icon: Info, color: 'text-purple-600', bg: 'bg-purple-50' },
                { label: 'Active Events', val: activeEventsCount, icon: Event, color: 'text-blue-600', bg: 'bg-blue-50' },
                { label: 'Academy Courses', val: data.courses.length, icon: Course, color: 'text-amber-600', bg: 'bg-amber-50' },
                { label: 'Active Gigs', val: activeGigsCount, icon: Briefcase, color: 'text-indigo-600', bg: 'bg-indigo-50' },
                { label: 'Connect Leads', val: data.connect.length, icon: Users, color: 'text-brand-600', bg: 'bg-brand-50' },
            ];

            // --- VIEW 1: PUBLIC WEBSITE OVERVIEW ---
            if (!hasAdminAccess && !showLoginForm) {
                return (
                    <div className="flex-1 flex flex-col bg-slate-50 min-h-screen font-sans">
                        <nav className="bg-white border-b border-slate-200 sticky top-0 z-30 shadow-sm">
                            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                                <div className="flex justify-between h-16 items-center">
                                    <div className="flex items-center gap-3">
                                        <img src="logo.png" alt="MBTECH" className="h-8 w-auto object-contain" onError={(e)=>{e.target.style.display='none'}}/>
                                        <span className="text-lg font-bold text-slate-900 hidden sm:block border-l border-slate-300 pl-3">Website Overview</span>
                                    </div>
                                    <button onClick={() => setShowLoginForm(true)} className="px-5 py-2.5 bg-brand-600 hover:bg-brand-700 text-white rounded-xl font-bold text-sm transition-colors shadow-sm flex items-center gap-2">
                                        <Lock size={16}/> <span>Login as Admin</span>
                                    </button>
                                </div>
                            </div>
                        </nav>
                        <ProgressBar />
                        <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
                             <div className="text-center mb-12">
                                 <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 mb-4 tracking-tight">MBTECH System Overview</h1>
                                 <p className="text-slate-600 max-w-2xl mx-auto text-lg leading-relaxed">Public analytics dashboard. Log in as an administrator to manage the store inventory, publish blog posts, configure events, gigs and review user inquiries.</p>
                             </div>

                             <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-6">
                                 {dashboardStats.map((stat, i) => (
                                     <div key={i} className="bg-white p-6 rounded-[2rem] border border-slate-200 shadow-sm flex flex-col items-center text-center gap-4 hover:shadow-xl transition-all">
                                         <div className={"w-16 h-16 rounded-2xl flex items-center justify-center " + stat.bg + " " + stat.color}>
                                             <stat.icon size={28}/>
                                         </div>
                                         <div>
                                             <p className="text-4xl font-extrabold text-slate-800 mb-1">
                                                 {isSyncing && stat.val === 0 ? <span className="text-2xl text-slate-400 animate-pulse">...</span> : <AnimatedCounter target={stat.val} />}
                                             </p>
                                             <p className="text-slate-500 font-bold uppercase tracking-wider text-[10px] mt-2">{stat.label}</p>
                                         </div>
                                     </div>
                                 ))}
                             </div>
                        </main>
                        <GlobalFooter />
                    </div>
                );
            }

            // --- VIEW 2: LOGIN PASSCODE SCREEN ---
            if (!hasAdminAccess && showLoginForm) {
                return (
                    <div className="flex-1 flex flex-col justify-between font-sans">
                        <div className="flex-1 flex items-center justify-center p-4 py-20 bg-slate-50">
                            <div className="bg-white p-8 rounded-[2rem] shadow-xl w-full max-w-md border border-slate-100 relative">
                                <div className="text-center mb-8">
                                    <div className="w-16 h-16 bg-brand-50 text-brand-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
                                        <Lock size={32}/>
                                    </div>
                                    <h1 className="text-2xl font-extrabold text-slate-900 mb-2">Workspace Access</h1>
                                    <p className="text-slate-500 text-sm">Sign in securely to manage the platform.</p>
                                </div>
                                
                                <button onClick={handleGoogleLogin} disabled={isAuthenticating} className="w-full flex items-center justify-center gap-3 py-3.5 px-4 border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors font-bold text-slate-700 mb-5 disabled:opacity-50">
                                    <svg className="w-5 h-5" viewBox="0 0 24 24"><path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/><path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/><path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/><path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/></svg>
                                    Sign in with Admin Email
                                </button>

                                <div className="flex items-center gap-3 mb-5">
                                    <div className="h-px bg-slate-200 flex-1"></div>
                                    <span className="text-xs text-slate-400 font-bold uppercase tracking-wider">Or use email & password</span>
                                    <div className="h-px bg-slate-200 flex-1"></div>
                                </div>

                                <form onSubmit={handleEmailLogin} className="space-y-4">
                                    <div>
                                        <input 
                                            type="email" 
                                            value={email} 
                                            onChange={(e) => setEmail(e.target.value)}
                                            placeholder="Admin Email" 
                                            className="w-full px-4 py-3.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 outline-none text-slate-800 transition-all font-medium"
                                            required
                                        />
                                    </div>
                                    <div className="mb-6">
                                        <input 
                                            type="password" 
                                            value={password} 
                                            onChange={(e) => setPassword(e.target.value)}
                                            placeholder="Password" 
                                            className="w-full px-4 py-3.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 outline-none text-slate-800 transition-all font-medium tracking-wide"
                                            required
                                        />
                                    </div>
                                    {authError && <div className="p-3 bg-red-50 text-red-600 rounded-xl text-sm font-medium flex items-start gap-2 border border-red-100"><ShieldAlert size={18} className="shrink-0 mt-0.5"/>{authError}</div>}
                                    <button type="submit" disabled={isAuthenticating} className="w-full py-4 px-4 bg-brand-600 hover:bg-brand-700 text-white rounded-xl font-bold shadow-lg shadow-brand-500/20 transition-all hover:-translate-y-0.5 flex items-center justify-center gap-2">
                                        {isAuthenticating ? <Loader2 className="animate-spin" size={20}/> : <span>Unlock Workspace</span>}
                                    </button>
                                </form>
                                <div className="mt-8 text-center border-t border-slate-100 pt-6">
                                    <button type="button" onClick={() => setShowLoginForm(false)} className="text-sm font-bold text-slate-500 hover:text-slate-800 transition-colors">
                                        &larr; Return to Overview
                                    </button>
                                </div>
                            </div>
                        </div>
                        <GlobalFooter />
                    </div>
                );
            }

            // --- VIEW 3: ADMIN DASHBOARD (Authenticated) ---
            const navItems = [
                { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
                { id: 'store', label: 'Store', icon: StoreIcon },
                { id: 'gigs', label: 'Gigs Mgt', icon: Briefcase },
                { id: 'events', label: 'Events', icon: Event },
                { id: 'info', label: 'Blog', icon: Info },
                { id: 'courses', label: 'Academy', icon: Course },
                { id: 'connect', label: 'Leads', icon: Users },
            ];

            return (
                <div className="flex-1 flex flex-col font-sans">
                    {/* Top Navigation */}
                    <nav className="bg-white border-b border-slate-200 sticky top-0 z-30 shadow-sm">
                        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                            <div className="flex justify-between h-16">
                                <div className="flex overflow-hidden">
                                    <div className="flex-shrink-0 flex items-center gap-3 mr-8">
                                        <img src="logo.png" alt="MBTECH" className="h-8 w-auto object-contain" onError={(e)=>{e.target.style.display='none'}}/>
                                        <span className="text-lg font-bold text-slate-900 hidden sm:block border-l border-slate-300 pl-3">Workspace</span>
                                    </div>
                                    
                                    {/* Desktop Tabs */}
                                    <div className="hidden lg:flex space-x-6 overflow-x-auto hide-scrollbar">
                                        {navItems.map(item => (
                                            <button 
                                                key={item.id} 
                                                onClick={() => setActiveTab(item.id)}
                                                className={"whitespace-nowrap py-4 px-1 border-b-[3px] font-bold text-sm flex items-center transition-colors " + (activeTab === item.id ? 'border-brand-600 text-brand-600' : 'border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300')}
                                            >
                                                <item.icon size={16} />
                                                <span className="ml-2">{item.label}</span>
                                            </button>
                                        ))}
                                    </div>
                                </div>
                                <div className="flex items-center space-x-3">
                                    <button onClick={() => setSettingsModalOpen(true)} className="text-slate-400 hover:text-slate-700 p-2 rounded-full hover:bg-slate-100 transition-colors" title="Settings">
                                        <Settings size={20}/>
                                    </button>
                                    <button onClick={handleLogout} className="text-slate-400 hover:text-red-500 p-2 rounded-full hover:bg-red-50 transition-colors" title="Logout">
                                        <LogOut size={20}/>
                                    </button>
                                </div>
                            </div>
                        </div>
                        {/* Mobile Tabs */}
                        <div className="lg:hidden border-t border-slate-100 bg-slate-50 px-2 py-2 flex overflow-x-auto hide-scrollbar space-x-2 snap-x">
                             {navItems.map(item => (
                                <button 
                                    key={item.id} 
                                    onClick={() => setActiveTab(item.id)}
                                    className={"snap-start whitespace-nowrap px-4 py-2.5 rounded-xl text-sm font-bold flex items-center transition-colors " + (activeTab === item.id ? 'bg-brand-100 text-brand-700 border border-brand-200' : 'text-slate-600 hover:bg-slate-200')}
                                >
                                    <item.icon size={16}/>
                                    <span className="ml-2">{item.label}</span>
                                </button>
                            ))}
                        </div>
                    </nav>
                    <ProgressBar />

                    {/* Main Content Area */}
                    <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                        {isSyncing && (
                            <div className="mb-6 flex items-center justify-between bg-brand-50 text-brand-700 px-4 py-3 rounded-xl text-sm font-bold border border-brand-100 shadow-sm">
                                <div className="flex items-center gap-3">
                                    <Sync size={16} className="animate-spin" />
                                    <span>Live syncing with Firestore Database...</span>
                                </div>
                                <span>{syncProgress}%</span>
                            </div>
                        )}

                        {activeTab !== 'dashboard' && (
                            <div className="relative mb-6">
                                <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                                <input
                                    type="search"
                                    value={adminSearch}
                                    onChange={(e) => setAdminSearch(e.target.value)}
                                    placeholder="Search this workspace..."
                                    className="w-full pl-11 pr-4 py-3.5 bg-white border border-slate-200 rounded-xl text-sm font-medium outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
                                />
                            </div>
                        )}
                        
                        {/* DASHBOARD */}
                        {activeTab === 'dashboard' && (
                            <div className="space-y-6 animate-in fade-in">
                                <h2 className="text-3xl font-extrabold text-slate-900">System Dashboard</h2>
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                    {dashboardStats.map((stat, i) => (
                                        <div key={i} className="bg-white p-6 rounded-[2rem] border border-slate-200 shadow-sm flex items-center gap-5 hover:shadow-md transition-shadow">
                                            <div className={"w-14 h-14 rounded-xl flex items-center justify-center " + stat.bg + " " + stat.color}>
                                                <stat.icon size={24}/>
                                            </div>
                                            <div>
                                                <p className="text-slate-500 text-xs font-bold uppercase tracking-wider mb-1">{stat.label}</p>
                                                <p className="text-3xl font-extrabold text-slate-800">
                                                    {isSyncing && stat.val === 0 ? <span className="text-xl text-slate-400 animate-pulse">...</span> : <span>{stat.val}</span>}
                                                </p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                                
                                <div className="mt-12 bg-white rounded-[2rem] border border-slate-200 p-8 text-center shadow-sm">
                                    <h3 className="text-xl font-bold text-slate-900 mb-2">Welcome to your connected Workspace</h3>
                                    <p className="text-slate-500">Select a tab above to manage your Store, Courses, Gigs, News Updates, and view user leads generated from your platform.</p>
                                </div>
                            </div>
                        )}

                        {/* STORE TAB */}
                        {activeTab === 'store' && (
                            <div className="animate-in fade-in">
                                <div className="flex justify-between items-center mb-6">
                                    <h2 className="text-2xl font-extrabold text-slate-900">Store Inventory</h2>
                                    <div className="flex gap-3">
                                        <input type="file" accept=".csv" ref={storeFileInput} onChange={(e) => handleCSVImport(e, 'store')} className="hidden" />
                                        <button onClick={() => storeFileInput.current?.click()} className="bg-white border border-slate-200 hover:border-brand-500 text-slate-700 px-5 py-2.5 rounded-xl font-bold flex items-center shadow-sm transition-all hover:-translate-y-0.5">
                                            <UploadCloud size={18}/> <span className="ml-2 hidden sm:inline">Import CSV</span>
                                        </button>
                                        <button onClick={() => openModal(null, setStoreModalOpen, 'store')} className="bg-brand-600 hover:bg-brand-700 text-white px-5 py-2.5 rounded-xl font-bold flex items-center shadow-sm transition-all hover:-translate-y-0.5">
                                            <Plus size={18}/> <span className="ml-2">Add Item</span>
                                        </button>
                                    </div>
                                </div>
                                <div className="bg-white rounded-[2rem] border border-slate-200 shadow-sm overflow-hidden w-full">
                                    <div className="overflow-x-auto">
                                        <table className="w-full text-left border-collapse min-w-[900px]">
                                            <thead>
                                                <tr className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wider border-b border-slate-200">
                                                    <th className="p-5 font-bold">Product</th>
                                                    <th className="p-5 font-bold">Category</th>
                                                    <th className="p-5 font-bold">Type</th>
                                                    <th className="p-5 font-bold">Price (₦)</th>
                                                    <th className="p-5 font-bold text-right">Actions</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-slate-100">
                                                {filteredStore.map(item => (
                                                    <tr key={item.id} className="hover:bg-slate-50 transition-colors">
                                                        <td className="p-5 flex items-center gap-4 min-w-[250px]">
                                                            <img src={productImageUrl(item.image, item.category)} alt="" className="w-12 h-12 rounded-xl object-cover bg-slate-100 border border-slate-200 flex-shrink-0" onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = categoryFallbackImage(item.category); }} />
                                                            <div>
                                                                <span className="font-bold text-slate-800 line-clamp-1">{item.name}</span>
                                                                {item.featured && <span className="text-[9px] bg-amber-100 text-amber-800 px-2 py-0.5 rounded font-bold uppercase">Featured</span>}
                                                            </div>
                                                        </td>
                                                        <td className="p-5 text-sm text-slate-600 whitespace-nowrap font-medium">{item.category}</td>
                                                        <td className="p-5 whitespace-nowrap">
                                                            <span className={"text-[10px] font-bold uppercase tracking-wider px-3 py-1.5 rounded-lg " + (item.type === 'service' ? 'bg-purple-50 text-purple-700' : 'bg-blue-50 text-blue-700')}>
                                                                {item.type === 'service' ? 'Service' : 'Good'}
                                                            </span>
                                                        </td>
                                                        <td className="p-5 text-base font-extrabold text-slate-800 whitespace-nowrap">{(item.price || 0).toLocaleString()}</td>
                                                        <td className="p-5 text-right whitespace-nowrap">
                                                            <div className="flex justify-end gap-2">
                                                                <button onClick={() => openModal(item, setStoreModalOpen, 'store')} className="p-2 text-slate-400 hover:text-brand-600 bg-white border border-slate-200 hover:border-brand-200 rounded-lg shadow-sm"><Edit size={16}/></button>
                                                                <button onClick={() => handleDelete('store', item.id)} className="p-2 text-slate-400 hover:text-red-600 bg-white border border-slate-200 hover:border-red-200 rounded-lg shadow-sm"><Delete size={16}/></button>
                                                            </div>
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                        {data.store.length === 0 && (
                                            <div className="p-16 text-center text-slate-500 font-medium">
                                                {isSyncing ? <span>Syncing data from Firestore...</span> : <span>Store is empty. Add your first product.</span>}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* GIGS TAB */}
                        {activeTab === 'gigs' && (
                            <div className="animate-in fade-in">
                                <div className="flex justify-between items-center mb-6">
                                    <h2 className="text-2xl font-extrabold text-slate-900">Gigs & Opportunities</h2>
                                    <div className="flex gap-3">
                                        <input type="file" accept=".csv" ref={gigsFileInput} onChange={(e) => handleCSVImport(e, 'gigs')} className="hidden" />
                                        <button onClick={() => gigsFileInput.current?.click()} className="bg-white border border-slate-200 hover:border-brand-500 text-slate-700 px-5 py-2.5 rounded-xl font-bold flex items-center shadow-sm transition-all hover:-translate-y-0.5">
                                            <UploadCloud size={18}/> <span className="ml-2 hidden sm:inline">Import CSV</span>
                                        </button>
                                        <button onClick={() => openModal(null, setGigModalOpen)} className="bg-brand-600 hover:bg-brand-700 text-white px-5 py-2.5 rounded-xl font-bold flex items-center shadow-sm transition-all hover:-translate-y-0.5">
                                            <Plus size={18}/> <span className="ml-2">Post Gig</span>
                                        </button>
                                    </div>
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                    {filteredGigs.map(gig => {
                                        let badgeColor = "bg-slate-100 text-slate-700";
                                        if(gig.type?.includes("Intern")) badgeColor = "bg-blue-100 text-blue-700";
                                        if(gig.type?.includes("Freelance")) badgeColor = "bg-purple-100 text-purple-700";
                                        if(gig.type?.includes("Full-Time")) badgeColor = "bg-emerald-100 text-emerald-700";
                                        if(gig.type?.includes("NYSC")) badgeColor = "bg-orange-100 text-orange-700";

                                        return (
                                        <div key={gig.id} className="bg-white rounded-[2rem] border border-slate-200 shadow-sm overflow-hidden flex flex-col group hover:shadow-xl transition-all p-6">
                                            <div className="flex justify-between items-start mb-4">
                                                <span className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-md ${badgeColor}`}>{gig.type}</span>
                                                <div className={"px-2.5 py-1 rounded-full text-[10px] uppercase font-bold tracking-wider " + (gig.status === 'Active' ? 'bg-green-50 text-green-600' : 'bg-red-50 text-red-600')}>
                                                    {gig.status || 'Active'}
                                                </div>
                                            </div>
                                            <h3 className="font-extrabold text-xl text-slate-900 leading-tight mb-2">{gig.title}</h3>
                                            
                                            {gig.rate && (
                                                <div className="flex items-center gap-1.5 mt-1 mb-3">
                                                    <span className="text-sm font-black text-emerald-600">{gig.currency === 'USD' ? '$' : '₦'}{gig.rate.toLocaleString()}</span>
                                                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">/ {gig.rateType || 'Task'}</span>
                                                </div>
                                            )}

                                            <div className="flex items-center gap-1.5 text-xs text-slate-500 mb-4 font-medium">
                                                <Location size={14}/> {gig.location}
                                            </div>
                                            <p className="text-sm text-slate-500 line-clamp-3 mb-6 flex-1 leading-relaxed">{gig.description}</p>
                                            <div className="flex justify-end gap-2 pt-4 border-t border-slate-100">
                                                <button onClick={() => openModal(gig, setGigModalOpen)} className="p-2.5 text-slate-400 hover:text-brand-600 bg-slate-50 hover:bg-brand-50 rounded-xl transition-colors"><Edit size={16}/></button>
                                                <button onClick={() => handleDelete('gigs', gig.id)} className="p-2.5 text-slate-400 hover:text-red-600 bg-slate-50 hover:bg-red-50 rounded-xl transition-colors"><Delete size={16}/></button>
                                            </div>
                                        </div>
                                    )})}
                                    {data.gigs.length === 0 && (
                                        <div className="col-span-full py-16 text-center text-slate-400 bg-white rounded-[2rem] border border-slate-200 border-dashed">
                                            {isSyncing ? <span>Syncing gigs...</span> : <span>No gigs found. Post a new opportunity above.</span>}
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}

                        {/* EVENTS TAB */}
                        {activeTab === 'events' && (
                            <div className="animate-in fade-in">
                                <div className="flex justify-between items-center mb-6">
                                    <h2 className="text-2xl font-extrabold text-slate-900">Events Management</h2>
                                    <button onClick={() => openModal(null, setEventModalOpen)} className="bg-brand-600 hover:bg-brand-700 text-white px-5 py-2.5 rounded-xl font-bold flex items-center shadow-sm transition-all hover:-translate-y-0.5">
                                        <Plus size={18}/> <span className="ml-2">Create Event</span>
                                    </button>
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                    {filteredEvents.map(event => (
                                        <div key={event.id} className="bg-white rounded-[2rem] border border-slate-200 shadow-sm overflow-hidden flex flex-col group hover:shadow-xl transition-all">
                                            <div className="h-48 bg-slate-900 relative overflow-hidden">
                                                <img src={event.image || 'https://placehold.co/600x400?text=Event'} alt={event.title ? `Event cover: ${event.title}` : 'Event cover'} className="w-full h-full object-cover opacity-90 group-hover:scale-105 transition-transform duration-500" />
                                                <div className={"absolute top-4 right-4 px-3 py-1.5 rounded-lg text-[10px] uppercase tracking-widest font-extrabold shadow-sm " + (event.status === 'Active' ? 'bg-white/90 backdrop-blur text-brand-dark' : event.status === 'Cancelled' ? 'bg-red-600 text-white' : 'bg-slate-800 text-white')}>
                                                    {event.status || 'Active'}
                                                </div>
                                            </div>
                                            <div className="p-6 flex-1 flex flex-col">
                                                <h3 className="font-extrabold text-xl text-slate-900 leading-tight mb-2">{event.title}</h3>
                                                <p className="text-sm text-brand-600 font-bold mb-4">{event.date} &#8226; {event.time}</p>
                                                <p className="text-sm text-slate-500 line-clamp-3 mb-6 flex-1 leading-relaxed">{event.description}</p>
                                                <div className="flex items-center justify-between pt-4 border-t border-slate-100">
                                                    <span className="text-xs font-bold text-slate-500 uppercase tracking-wider truncate max-w-[150px] flex items-center gap-1.5">
                                                        <Location size={14} className="text-brand-orange"/> {event.location}
                                                    </span>
                                                    <div className="flex gap-2 flex-shrink-0">
                                                        <button onClick={() => openModal(event, setEventModalOpen)} className="p-2.5 text-slate-400 hover:text-brand-600 bg-slate-50 hover:bg-brand-50 rounded-xl transition-colors"><Edit size={16}/></button>
                                                        <button onClick={() => handleDelete('events', event.id)} className="p-2.5 text-slate-400 hover:text-red-600 bg-slate-50 hover:bg-red-50 rounded-xl transition-colors"><Delete size={16}/></button>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                    {data.events.length === 0 && (
                                        <div className="col-span-full py-16 text-center text-slate-400 bg-white rounded-[2rem] border border-slate-200 border-dashed">
                                            {isSyncing ? <span>Syncing data...</span> : <span>No events found. Create one above.</span>}
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}

                        {/* INFO/BLOG TAB */}
                        {activeTab === 'info' && (
                            <div className="animate-in fade-in">
                                <div className="flex justify-between items-center mb-6">
                                    <h2 className="text-2xl font-extrabold text-slate-900">Blog & News</h2>
                                    <button onClick={() => openModal(null, setInfoModalOpen)} className="bg-brand-600 hover:bg-brand-700 text-white px-5 py-2.5 rounded-xl font-bold flex items-center shadow-sm transition-all hover:-translate-y-0.5">
                                        <Plus size={18}/> <span className="ml-2">Write Post</span>
                                    </button>
                                </div>
                                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                                    {filteredInfo.map(post => (
                                        <div key={post.id} className="bg-white rounded-[2rem] border border-slate-200 shadow-sm p-6 flex flex-col sm:flex-row gap-6 hover:shadow-lg transition-all group">
                                            <div className="w-full sm:w-40 h-48 sm:h-36 rounded-xl bg-slate-100 flex-shrink-0 overflow-hidden relative">
                                                <img src={post.image || 'https://placehold.co/400?text=News'} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" alt="" />
                                                {!post.published && <div className="absolute inset-0 bg-slate-900/60 flex items-center justify-center text-white text-xs font-bold tracking-wider">DRAFT</div>}
                                            </div>
                                            <div className="flex-1 flex flex-col justify-between">
                                                <div>
                                                    <div className="flex gap-2 mb-3">
                                                        <span className="text-[10px] font-extrabold uppercase tracking-widest text-brand-700 bg-brand-50 px-2.5 py-1 rounded-md">{post.category}</span>
                                                        <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400 border border-slate-100 px-2.5 py-1 rounded-md">{post.date}</span>
                                                    </div>
                                                    <h3 className="font-extrabold text-slate-900 text-lg leading-tight mb-2 group-hover:text-brand-600 transition-colors">{post.title}</h3>
                                                    <p className="text-sm text-slate-500 line-clamp-2 leading-relaxed">{post.excerpt}</p>
                                                </div>
                                                <div className="flex justify-end gap-2 mt-4 pt-4 border-t border-slate-100/60">
                                                    <button onClick={() => openModal(post, setInfoModalOpen)} className="text-xs font-bold text-slate-600 hover:text-brand-700 px-4 py-2 bg-slate-50 hover:bg-brand-50 rounded-lg transition-colors">Edit Article</button>
                                                    <button onClick={() => handleDelete('info', post.id)} className="text-xs font-bold text-red-500 hover:text-white px-4 py-2 bg-red-50 hover:bg-red-500 rounded-lg transition-colors">Delete</button>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                    {data.info.length === 0 && (
                                        <div className="col-span-full py-16 text-center text-slate-500 bg-white rounded-[2rem] border border-slate-200 border-dashed">
                                            {isSyncing ? <span>Syncing data...</span> : <span>No articles published yet.</span>}
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}

                        {/* COURSES TAB */}
                        {activeTab === 'courses' && (
                            <div className="animate-in fade-in">
                                <div className="flex justify-between items-center mb-6">
                                    <h2 className="text-2xl font-extrabold text-slate-900">Academy Programs</h2>
                                    <button onClick={() => openModal(null, setCourseModalOpen)} className="bg-brand-600 hover:bg-brand-700 text-white px-5 py-2.5 rounded-xl font-bold flex items-center shadow-sm transition-all hover:-translate-y-0.5">
                                        <Plus size={18}/> <span className="ml-2">Add Course</span>
                                    </button>
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                    {filteredCourses.map(course => (
                                        <div key={course.id} className="bg-white rounded-[2rem] border border-slate-200 shadow-sm overflow-hidden flex flex-col group hover:shadow-xl transition-all">
                                            <div className="h-48 bg-slate-100 relative overflow-hidden">
                                                <img src={course.image || 'https://placehold.co/600x400?text=No+Image'} alt={course.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                                                <div className="absolute inset-0 bg-gradient-to-t from-slate-900/80 to-transparent"></div>
                                                <div className="absolute top-4 right-4 bg-white/90 backdrop-blur-sm px-3 py-1.5 rounded-lg text-xs font-extrabold text-slate-900 shadow-sm">
                                                    ₦{(course.price||0).toLocaleString()}
                                                </div>
                                                <div className="absolute bottom-4 left-4">
                                                    <span className="text-[10px] font-bold uppercase tracking-widest text-white bg-brand-orange px-3 py-1.5 rounded-full">{course.category}</span>
                                                </div>
                                            </div>
                                            <div className="p-6 flex-1 flex flex-col">
                                                <h3 className="font-extrabold text-lg text-slate-900 leading-tight mb-2">{course.title}</h3>
                                                <p className="text-sm text-slate-500 line-clamp-2 mb-4 flex-1 leading-relaxed">{course.description}</p>
                                                <div className="flex items-center justify-between pt-4 border-t border-slate-100">
                                                    <span className={"text-[10px] font-bold uppercase tracking-widest px-3 py-1.5 rounded-lg " + (course.published !== false ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-100 text-slate-500')}>{course.published !== false ? 'Active' : 'Hidden'}</span>
                                                    <div className="flex gap-2">
                                                        <button onClick={() => openModal(course, setCourseModalOpen)} className="p-2.5 text-slate-400 hover:text-brand-600 bg-slate-50 hover:bg-brand-50 rounded-xl transition-colors"><Edit size={16}/></button>
                                                        <button onClick={() => handleDelete('courses', course.id)} className="p-2.5 text-slate-400 hover:text-red-600 bg-slate-50 hover:bg-red-50 rounded-xl transition-colors"><Delete size={16}/></button>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                    {data.courses.length === 0 && (
                                        <div className="col-span-full py-16 text-center text-slate-400 bg-white rounded-[2rem] border border-slate-200 border-dashed">
                                            {isSyncing ? <span>Syncing courses from database...</span> : <span>No courses found. Add one above.</span>}
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}

                        {/* CONNECT (USERS & LEADS) TAB */}
                        {activeTab === 'connect' && (
                            <div className="animate-in fade-in">
                                <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 mb-6">
                                    <div>
                                        <h2 className="text-2xl font-extrabold text-slate-900">User Inquiries & Leads</h2>
                                        <p className="text-sm text-slate-500 mt-1">{filteredLeads.length} of {data.connect.length} leads · changes sync live to CRM through Firebase.</p>
                                    </div>
                                    <button onClick={handleExportLeads} className="bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2.5 rounded-xl font-bold flex items-center shadow-sm transition-all hover:-translate-y-0.5">
                                        <Download size={18}/> <span className="ml-2">Export CSV</span>
                                    </button>
                                </div>
                                <div className="mb-4 rounded-xl border border-blue-100 bg-blue-50 px-4 py-3 text-sm text-blue-900">
                                    Brevo sync is limited to contacts who explicitly confirmed newsletter opt-in. General inquiries and leads stay in Firebase and CRM until they opt in.
                                </div>
                                <div className="bg-white rounded-[2rem] border border-slate-200 shadow-sm overflow-hidden w-full">
                                    <div className="overflow-x-auto">
                                        <table className="w-full text-left border-collapse min-w-[800px]">
                                            <thead>
                                                <tr className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wider border-b border-slate-200">
                                                    <th className="p-6 font-bold">Date</th>
                                                    <th className="p-6 font-bold">Contact Info</th>
                                                    <th className="p-6 font-bold">Status</th>
                                                    <th className="p-6 font-bold">Skill Interest</th>
                                                    <th className="p-6 font-bold text-right">Action</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-slate-100">
                                                {filteredLeads.map(lead => (
                                                    <tr key={lead.id} className="hover:bg-slate-50 transition-colors">
                                                        <td className="p-6 text-sm font-bold text-slate-500 whitespace-nowrap">{lead.createdAt?.seconds ? new Date(lead.createdAt.seconds * 1000).toLocaleDateString() : 'Recent'}</td>
                                                        <td className="p-6 min-w-[200px]">
                                                            <p className="font-extrabold text-slate-900">{lead.name}</p>
                                                            <p className="text-sm font-bold text-brand-600 hover:underline"><a href={"mailto:" + lead.email}>{lead.email}</a></p>
                                                            <p className="text-xs font-bold text-slate-400 mt-0.5">{lead.phone}</p>
                                                        </td>
                                                        <td className="p-6">
                                                            <label className="sr-only" htmlFor={`lead-status-${lead.id}`}>Lead status for {lead.name || lead.email}</label>
                                                            <select id={`lead-status-${lead.id}`} value={lead.status || 'Pending'} onChange={event => handleLeadStatus(lead.id, event.target.value)} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-bold text-slate-700 focus:ring-2 focus:ring-brand-500 outline-none">
                                                                {['Pending', 'Contacted', 'Converted', 'Lost'].map(status => <option key={status} value={status}>{status}</option>)}
                                                            </select>
                                                        </td>
                                                        <td className="p-6">
                                                            <span className="text-[10px] font-extrabold uppercase tracking-wider bg-brand-50 text-brand-700 px-3 py-1.5 rounded-lg">{lead.skill}</span>
                                                        </td>
                                                        <td className="p-6 text-right whitespace-nowrap">
                                                            <button type="button" aria-label={`View lead ${lead.name || lead.email}`} onClick={() => setSelectedLead(lead)} className="p-2.5 text-brand-600 hover:text-brand-700 bg-white border border-slate-200 rounded-xl shadow-sm"><Eye size={16}/></button>
                                                            <button type="button" aria-label={`Delete lead ${lead.name || lead.email}`} onClick={() => handleDelete('connect', lead.id)} className="ml-2 p-2.5 text-slate-400 hover:text-red-600 bg-white border border-slate-200 hover:border-red-200 rounded-xl shadow-sm"><Delete size={16}/></button>
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                        {filteredLeads.length === 0 && (
                                            <div className="p-16 text-center text-slate-500 font-medium">
                                                {isSyncing ? <span>Syncing leads...</span> : <span>{data.connect.length ? 'No leads match your search.' : 'No connect leads captured yet.'}</span>}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        )}
                    </main>

                    <GlobalFooter />

                    {/* MODALS FOR CRUD */}
                    
                    {/* Store Modal */}
                    <Modal isOpen={isStoreModalOpen} onClose={() => setStoreModalOpen(false)} title={currentItem ? "Edit Product/Service" : "Add to Store"}>
                        <form onSubmit={(e) => handleSave(e, 'store', setStoreModalOpen)} className="space-y-5">
                            <div>
                                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">Item Name</label>
                                <input name="name" required defaultValue={currentItem?.name} className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-500 outline-none text-slate-900 font-medium transition-all" />
                            </div>
                            <div className="grid grid-cols-2 gap-5">
                                <div>
                                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">Category</label>
                                    <select name="category" defaultValue={currentItem?.category || 'Solar & Energy'} className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-500 outline-none text-slate-900 font-medium transition-all appearance-none">
                                        <option value="Solar & Energy">Solar & Energy</option>
                                        <option value="Gadgets">Gadgets</option>
                                        <option value="Electricals">Electricals</option>
                                        <option value="Software">Software</option>
                                        <option value="Services">Services</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">Product Type</label>
                                    <select name="type" defaultValue={currentItem?.type || 'good'} className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-500 outline-none text-slate-900 font-medium transition-all appearance-none">
                                        <option value="good">Physical Good</option>
                                        <option value="service">Service / Installation</option>
                                    </select>
                                </div>
                            </div>
                            <div className="grid grid-cols-2 gap-5">
                                <div>
                                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">Price (₦)</label>
                                    <input name="price" type="number" required defaultValue={currentItem?.price} className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-500 outline-none text-slate-900 font-medium transition-all" />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">Stock Quantity</label>
                                    <input name="stock" type="number" required defaultValue={currentItem?.stock || 10} className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-500 outline-none text-slate-900 font-medium transition-all" />
                                </div>
                            </div>
                            <label className="relative inline-flex items-center cursor-pointer mb-2">
                                <input type="checkbox" name="featured" id="featured" defaultChecked={currentItem?.featured} className="sr-only peer" />
                                <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-brand-500/30 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-brand-600"></div>
                                <span className="ml-3 text-sm font-bold text-slate-700">Feature this product on homepage</span>
                            </label>
                            <div>
                                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">Product Image Source</label>
                                <select name="imageSource" value={storeImageSource} onChange={(e) => setStoreImageSource(e.target.value)} className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-500 outline-none text-slate-900 font-medium transition-all appearance-none">
                                    <option value="shortcut">GitHub product folder shortcut</option>
                                    <option value="url">External image URL</option>
                                </select>
                                <input key={`${storeImageSource}-${currentItem?.id || 'new'}`} name="image" defaultValue={storeImageSource === 'shortcut' ? (currentItem?.image || '').replace(/^\/product-img\//, '') : (currentItem?.image || '')} placeholder={storeImageSource === 'url' ? 'https://example.com/image.png' : 'gadgets/iphone/black/front.png'} className="mt-3 w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-500 outline-none text-slate-900 font-medium transition-all" />
                                <p className="mt-1.5 text-xs text-slate-400">
                                    {storeImageSource === 'shortcut'
                                        ? 'Shortcut is relative to public/product-img/.'
                                        : 'Use a direct, publicly accessible HTTPS image link.'}
                                    {' '}Leave blank or broken to use the selected category default.
                                </p>
                            </div>
                            <div>
                                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">Description</label>
                                <textarea 
                                    name="description" 
                                    rows="3" 
                                    defaultValue={currentItem?.description || ''} 
                                    placeholder="Detailed description of the product or service..."
                                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-500 outline-none text-slate-900 font-medium transition-all resize-y"
                                ></textarea>
                            </div>
                            <div className="pt-6 flex justify-end gap-3 border-t border-slate-100">
                                <button type="button" onClick={() => setStoreModalOpen(false)} className="px-5 py-3 text-slate-600 hover:text-slate-900 bg-white border border-slate-200 rounded-xl font-bold transition-colors">Cancel</button>
                                <button type="submit" className="px-6 py-3 text-white bg-brand-600 rounded-xl hover:bg-brand-700 font-bold shadow-lg shadow-brand-500/30 transition-all hover:-translate-y-0.5">Save Product</button>
                            </div>
                        </form>
                    </Modal>

                    {/* Gigs Modal */}
                    <Modal isOpen={isGigModalOpen} onClose={() => setGigModalOpen(false)} title={currentItem ? "Edit Gig" : "Post Opportunity"}>
                        <form onSubmit={(e) => handleSave(e, 'gigs', setGigModalOpen)} className="space-y-5">
                            <div>
                                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">Job/Gig Title</label>
                                <input name="title" required defaultValue={currentItem?.title} placeholder="e.g. React Developer Intern" className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-500 outline-none text-slate-900 font-medium transition-all" />
                            </div>
                            <div className="grid grid-cols-2 gap-5">
                                <div>
                                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">Type</label>
                                    <select name="type" defaultValue={currentItem?.type || 'Internship'} className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-500 outline-none text-slate-900 font-medium transition-all appearance-none">
                                        <option value="Internship">Internship</option>
                                        <option value="Freelance/Gig">Freelance / Gig</option>
                                        <option value="NYSC PPA">NYSC PPA</option>
                                        <option value="Full-Time Job">Full-Time Job</option>
                                        <option value="Volunteer">Volunteer</option>
                                        <option value="Mentorship">Mentorship</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">Location</label>
                                    <input name="location" required defaultValue={currentItem?.location} placeholder="Remote, Lagos, etc." className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-500 outline-none text-slate-900 font-medium transition-all" />
                                </div>
                            </div>
                            <div className="grid grid-cols-3 gap-5">
                                <div>
                                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">Rate (Optional)</label>
                                    <input name="rate" type="number" defaultValue={currentItem?.rate} placeholder="e.g. 50000" className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-500 outline-none text-slate-900 font-medium transition-all" />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">Currency</label>
                                    <select name="currency" defaultValue={currentItem?.currency || 'NGN'} className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-500 outline-none text-slate-900 font-medium transition-all appearance-none">
                                        <option value="NGN">NGN (₦)</option>
                                        <option value="USD">USD ($)</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">Rate Type</label>
                                    <select name="rateType" defaultValue={currentItem?.rateType || 'Task'} className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-500 outline-none text-slate-900 font-medium transition-all appearance-none">
                                        <option value="Task">Per Task / Fixed</option>
                                        <option value="Month">Per Month</option>
                                        <option value="Hour">Per Hour</option>
                                    </select>
                                </div>
                            </div>
                            <div>
                                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">Short Description</label>
                                <textarea name="description" required rows="3" defaultValue={currentItem?.description} placeholder="Briefly describe the role, requirements, or scope..." className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-500 outline-none text-slate-900 font-medium transition-all resize-none"></textarea>
                            </div>
                            <div>
                                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">Status</label>
                                <select name="status" defaultValue={currentItem?.status || 'Active'} className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-500 outline-none text-slate-900 font-medium transition-all appearance-none">
                                    <option value="Active">Active</option>
                                    <option value="Closed">Closed</option>
                                </select>
                            </div>
                            <div className="pt-6 flex justify-end gap-3 border-t border-slate-100">
                                <button type="button" onClick={() => setGigModalOpen(false)} className="px-5 py-3 text-slate-600 hover:text-slate-900 bg-white border border-slate-200 rounded-xl font-bold transition-colors">Cancel</button>
                                <button type="submit" className="px-6 py-3 text-white bg-brand-600 rounded-xl hover:bg-brand-700 font-bold shadow-lg shadow-brand-500/30 transition-all hover:-translate-y-0.5">Save Opportunity</button>
                            </div>
                        </form>
                    </Modal>

                    {/* Events Modal */}
                    <Modal isOpen={isEventModalOpen} onClose={() => setEventModalOpen(false)} title={currentItem ? "Edit Event" : "Create Event"}>
                        <form onSubmit={(e) => handleSave(e, 'events', setEventModalOpen)} className="space-y-5">
                            <div>
                                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">Event Title</label>
                                <input name="title" required defaultValue={currentItem?.title} className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-500 outline-none text-slate-900 font-medium transition-all" />
                            </div>
                            <div className="grid grid-cols-2 gap-5">
                                <div>
                                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">Date</label>
                                    <input name="date" type="date" required defaultValue={currentItem?.date} className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-500 outline-none text-slate-900 font-medium transition-all" />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">Time</label>
                                    <input name="time" type="time" required defaultValue={currentItem?.time} className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-500 outline-none text-slate-900 font-medium transition-all" />
                                </div>
                            </div>
                            <div>
                                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">Location / Link</label>
                                <input name="location" required defaultValue={currentItem?.location} placeholder="e.g. Google Meet Link" className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-500 outline-none text-slate-900 font-medium transition-all" />
                            </div>
                            <div>
                                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">Image URL</label>
                                <input name="image" type="url" required defaultValue={currentItem?.image} placeholder="https://..." className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-500 outline-none text-slate-900 font-medium transition-all" />
                            </div>
                            <div>
                                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">Description</label>
                                <textarea name="description" required rows="3" defaultValue={currentItem?.description} className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-500 outline-none text-slate-900 font-medium transition-all resize-none"></textarea>
                            </div>
                            <div>
                                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">Status</label>
                                <select name="status" defaultValue={currentItem?.status || 'Active'} className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-500 outline-none text-slate-900 font-medium transition-all appearance-none">
                                    <option value="Active">Active</option>
                                    <option value="Completed">Completed</option>
                                    <option value="Cancelled">Cancelled</option>
                                </select>
                            </div>
                            <div className="pt-6 flex justify-end gap-3 border-t border-slate-100">
                                <button type="button" onClick={() => setEventModalOpen(false)} className="px-5 py-3 text-slate-600 hover:text-slate-900 bg-white border border-slate-200 rounded-xl font-bold transition-colors">Cancel</button>
                                <button type="submit" className="px-6 py-3 text-white bg-brand-600 rounded-xl hover:bg-brand-700 font-bold shadow-lg shadow-brand-500/30 transition-all hover:-translate-y-0.5">Save Event</button>
                            </div>
                        </form>
                    </Modal>

                    {/* Info Modal */}
                    <Modal isOpen={isInfoModalOpen} onClose={() => setInfoModalOpen(false)} title={currentItem ? "Edit Blog Post" : "Write Blog Post"} maxWidth="max-w-2xl">
                        <form onSubmit={(e) => handleSave(e, 'info', setInfoModalOpen, { date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }), author: 'MBTECH Admin', published: e.target.status.value === 'Published' })} className="space-y-5">
                            <div className="grid grid-cols-2 gap-5">
                                <div>
                                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">Post Title</label>
                                    <input name="title" required defaultValue={currentItem?.title} className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-500 outline-none text-slate-900 font-medium transition-all" />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">Category</label>
                                    <input name="category" required defaultValue={currentItem?.category || 'Updates'} placeholder="e.g. Tech News" className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-500 outline-none text-slate-900 font-medium transition-all" />
                                </div>
                            </div>
                            <div>
                                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">Cover Image URL</label>
                                <input name="image" type="url" required defaultValue={currentItem?.image} placeholder="https://..." className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-500 outline-none text-slate-900 font-medium transition-all" />
                            </div>
                            <div>
                                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">Short Excerpt</label>
                                <textarea name="excerpt" required rows="2" defaultValue={currentItem?.excerpt} placeholder="A quick summary for homepage..." className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-500 outline-none text-slate-900 font-medium transition-all resize-none"></textarea>
                            </div>
                            <div>
                                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">Full Content</label>
                                <textarea name="content" required rows="8" defaultValue={currentItem?.content} placeholder="Write the full article details here..." className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-500 outline-none text-slate-900 font-medium transition-all resize-y leading-relaxed"></textarea>
                            </div>
                            <div>
                                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">Visibility Status</label>
                                <select name="status" defaultValue={currentItem?.published !== false ? 'Published' : 'Draft'} className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-500 outline-none text-slate-900 font-medium transition-all appearance-none">
                                    <option value="Published">Published (Visible to public)</option>
                                    <option value="Draft">Draft (Hidden)</option>
                                </select>
                            </div>
                            <div className="pt-6 flex justify-end gap-3 border-t border-slate-100">
                                <button type="button" onClick={() => setInfoModalOpen(false)} className="px-5 py-3 text-slate-600 hover:text-slate-900 bg-white border border-slate-200 rounded-xl font-bold transition-colors">Cancel</button>
                                <button type="submit" className="px-6 py-3 text-white bg-brand-600 rounded-xl hover:bg-brand-700 font-bold shadow-lg shadow-brand-500/30 transition-all hover:-translate-y-0.5">Publish Post</button>
                            </div>
                        </form>
                    </Modal>

                    {/* Course Modal */}
                    <Modal isOpen={isCourseModalOpen} onClose={() => setCourseModalOpen(false)} title={currentItem ? "Edit Course" : "Create Course"} maxWidth="max-w-2xl">
                        <form onSubmit={(e) => handleSave(e, 'courses', setCourseModalOpen, { published: e.target.status.value === 'Active' })} className="space-y-5">
                            <div className="grid grid-cols-2 gap-5">
                                <div>
                                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">Course Title</label>
                                    <input name="title" required defaultValue={currentItem?.title} className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-500 outline-none text-slate-900 font-medium transition-all" />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">Category</label>
                                    <select name="category" defaultValue={currentItem?.category || 'Tech'} className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-500 outline-none text-slate-900 font-medium transition-all appearance-none">
                                        <option value="Tech">Tech</option>
                                        <option value="Design">Design</option>
                                        <option value="Engineering">Engineering</option>
                                    </select>
                                </div>
                            </div>
                            <div className="grid grid-cols-3 gap-5">
                                <div>
                                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">Price (₦)</label>
                                    <input name="price" type="number" required defaultValue={currentItem?.price} className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-500 outline-none text-slate-900 font-medium transition-all" />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">Duration</label>
                                    <input name="duration" required defaultValue={currentItem?.duration} placeholder="e.g. 8 Weeks" className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-500 outline-none text-slate-900 font-medium transition-all" />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">Level</label>
                                    <select name="level" defaultValue={currentItem?.level || 'Beginner'} className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-500 outline-none text-slate-900 font-medium transition-all appearance-none">
                                        <option value="Beginner">Beginner</option>
                                        <option value="Intermediate">Intermediate</option>
                                        <option value="Advanced">Advanced</option>
                                    </select>
                                </div>
                            </div>
                            <div className="grid grid-cols-2 gap-5">
                                <div>
                                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">Image URL</label>
                                    <input name="image" type="url" required defaultValue={currentItem?.image} placeholder="https://..." className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-500 outline-none text-slate-900 font-medium transition-all" />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">Icon Name</label>
                                    <select name="iconName" defaultValue={currentItem?.iconName || 'Code'} className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-500 outline-none text-slate-900 font-medium transition-all appearance-none">
                                        <option value="Code">Code (Dev)</option>
                                        <option value="Palette">Palette (UI/UX)</option>
                                        <option value="Zap">Zap (Solar)</option>
                                        <option value="Shield">Shield (Security)</option>
                                        <option value="Database">Database (Backend)</option>
                                        <option value="Video">Video (Editing)</option>
                                        <option value="Megaphone">Megaphone (Marketing)</option>
                                        <option value="Settings">Settings (Hardware)</option>
                                        <option value="ShieldAlert">ShieldAlert (CCTV)</option>
                                        <option value="Plug">Plug (Electrical)</option>
                                    </select>
                                </div>
                            </div>
                            <div>
                                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">Short Description</label>
                                <textarea name="description" required rows="2" defaultValue={currentItem?.description} className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-500 outline-none text-slate-900 font-medium transition-all resize-none"></textarea>
                            </div>
                            <div>
                                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">Curriculum (One module per line)</label>
                                <textarea name="curriculumRaw" required rows="4" defaultValue={currentItem?.curriculum?.join('\n')} placeholder="Introduction to React&#10;State Management&#10;API Integration..." className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-500 outline-none text-slate-900 font-medium transition-all resize-y leading-relaxed"></textarea>
                            </div>
                            <div>
                                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">Status</label>
                                <select name="status" defaultValue={currentItem?.published !== false ? 'Active' : 'Hidden'} className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-500 outline-none text-slate-900 font-medium transition-all appearance-none">
                                    <option value="Active">Active (Visible)</option>
                                    <option value="Hidden">Hidden</option>
                                </select>
                            </div>
                            <div className="pt-6 flex justify-end gap-3 border-t border-slate-100">
                                <button type="button" onClick={() => setCourseModalOpen(false)} className="px-5 py-3 text-slate-600 hover:text-slate-900 bg-white border border-slate-200 rounded-xl font-bold transition-colors">Cancel</button>
                                <button type="submit" className="px-6 py-3 text-white bg-brand-600 rounded-xl hover:bg-brand-700 font-bold shadow-lg shadow-brand-500/30 transition-all hover:-translate-y-0.5">Save Course</button>
                            </div>
                        </form>
                    </Modal>

                    {/* Settings Modal */}
                    <Modal isOpen={isSettingsModalOpen} onClose={() => setSettingsModalOpen(false)} title="Security Settings">
                        <div className="space-y-4">
                            <div className="bg-blue-50 p-4 rounded-xl border border-blue-100 flex gap-3 text-brand-700 text-sm font-medium mb-4">
                                <Info className="shrink-0 mt-0.5"/>
                                <p>Admin accounts and passwords are now managed securely via Firebase Authentication.</p>
                            </div>
                            <p className="text-slate-600 text-sm leading-relaxed">To add a new administrator, change a password, or revoke access, please log in to your <a href="https://console.firebase.google.com/" target="_blank" rel="noopener noreferrer" className="text-brand-600 font-bold hover:underline">Firebase Console</a> and navigate to the <strong>Authentication</strong> tab.</p>
                            <div className="pt-6 flex justify-end gap-3 border-t border-slate-100 mt-4">
                                <button type="button" onClick={() => setSettingsModalOpen(false)} className="px-5 py-3 text-slate-600 hover:text-slate-900 bg-slate-100 border border-transparent hover:border-slate-200 rounded-xl font-bold transition-all">Close Window</button>
                            </div>
                        </div>
                    </Modal>

                    <Modal isOpen={Boolean(selectedLead)} onClose={() => setSelectedLead(null)} title="Lead details">
                        {selectedLead && (
                            <div className="space-y-4">
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    <div className="rounded-xl bg-slate-50 p-4"><p className="text-xs font-bold uppercase tracking-wider text-slate-500">Name</p><p className="mt-1 font-bold text-slate-900">{selectedLead.name || 'Not provided'}</p></div>
                                    <div className="rounded-xl bg-slate-50 p-4"><p className="text-xs font-bold uppercase tracking-wider text-slate-500">Type</p><p className="mt-1 font-bold text-slate-900">{selectedLead.type || 'Lead'}</p></div>
                                    <div className="rounded-xl bg-slate-50 p-4"><p className="text-xs font-bold uppercase tracking-wider text-slate-500">Email</p><p className="mt-1 break-all font-bold text-slate-900">{selectedLead.email || 'Not provided'}</p></div>
                                    <div className="rounded-xl bg-slate-50 p-4"><p className="text-xs font-bold uppercase tracking-wider text-slate-500">Phone</p><p className="mt-1 font-bold text-slate-900">{selectedLead.phone || 'Not provided'}</p></div>
                                    <div className="rounded-xl bg-slate-50 p-4"><p className="text-xs font-bold uppercase tracking-wider text-slate-500">Status</p><p className="mt-1 font-bold text-slate-900">{selectedLead.status || 'Pending'}</p></div>
                                    <div className="rounded-xl bg-slate-50 p-4"><p className="text-xs font-bold uppercase tracking-wider text-slate-500">Interest</p><p className="mt-1 font-bold text-slate-900">{selectedLead.opportunity || selectedLead.skill || selectedLead.subject || 'General inquiry'}</p></div>
                                    <div className="rounded-xl bg-slate-50 p-4"><p className="text-xs font-bold uppercase tracking-wider text-slate-500">Brevo marketing consent</p><p className="mt-1 font-bold text-slate-900">{selectedLead.marketingOptIn === true ? `Opted in · ${selectedLead.marketingConsentSource || 'recorded consent'}` : 'Not recorded · stays out of Brevo'}</p></div>
                                </div>
                                {selectedLead.marketingOptIn === true && selectedLead.marketingConsentEvidence && <div className="rounded-xl border border-emerald-100 bg-emerald-50 p-4"><p className="text-xs font-bold uppercase tracking-wider text-emerald-800">Consent evidence</p><p className="mt-1 text-sm text-emerald-900">{selectedLead.marketingConsentEvidence}</p></div>}
                                {(selectedLead.message || selectedLead.enquiry) && <div className="rounded-xl border border-slate-200 p-4"><p className="text-xs font-bold uppercase tracking-wider text-slate-500">Message</p><p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-slate-700">{selectedLead.message || selectedLead.enquiry}</p></div>}
                                <div className="flex flex-col-reverse sm:flex-row sm:justify-between gap-2 border-t border-slate-100 pt-4">
                                    {selectedLead.marketingOptIn !== true && selectedLead.email && <button type="button" onClick={() => setConsentModalOpen(true)} className="rounded-xl border border-brand-blue/20 bg-brand-blue/5 px-4 py-3 text-sm font-bold text-brand-blue hover:bg-brand-blue/10">Record verified prior consent</button>}
                                    <button type="button" onClick={() => setSelectedLead(null)} className="rounded-xl bg-slate-100 px-5 py-3 font-bold text-slate-700 hover:bg-slate-200">Close</button>
                                </div>
                            </div>
                        )}
                    </Modal>

                    <Modal isOpen={isConsentModalOpen} onClose={() => setConsentModalOpen(false)} title="Verify prior marketing consent">
                        <form onSubmit={handleVerifyLegacyConsent} className="space-y-4">
                            <p className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">Use this only when you have a real, reviewable record that this person agreed to marketing email. This records the evidence and sends the contact through Brevo double opt-in; it does not add them as confirmed.</p>
                            <label className="block text-sm font-bold text-slate-700">Date consent was given<input type="date" required max={new Date().toISOString().slice(0,10)} value={consentDate} onChange={event => setConsentDate(event.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-3 font-medium"/></label>
                            <label className="block text-sm font-bold text-slate-700">Evidence type<select required value={consentEvidence} onChange={event => setConsentEvidence(event.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-3 font-medium"><option value="">Select evidence type</option><option value="Recorded email consent">Recorded email consent</option><option value="Signed consent form">Signed consent form</option><option value="Verified website opt-in">Verified website opt-in</option><option value="Other written record">Other written record</option></select></label>
                            <label className="block text-sm font-bold text-slate-700">Where can the record be verified?<textarea required minLength={5} maxLength={300} value={consentNote} onChange={event => setConsentNote(event.target.value)} placeholder="For example: CRM note or dated form reference" className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-3 font-medium" rows={3}/></label>
                            <div className="flex justify-end gap-2 border-t border-slate-100 pt-4"><button type="button" onClick={() => setConsentModalOpen(false)} className="rounded-xl bg-slate-100 px-4 py-3 font-bold text-slate-700">Cancel</button><button type="submit" className="rounded-xl bg-brand-blue px-5 py-3 font-bold text-white">Record consent</button></div>
                        </form>
                    </Modal>

                    {/* Toasts */}
                    {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
                </div>
            );
        }

        const root = createRoot(document.getElementById('root'));
        root.render(<App />);
    
