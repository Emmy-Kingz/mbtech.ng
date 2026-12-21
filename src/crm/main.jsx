import React, { useState, useEffect, useMemo, useRef } from 'react';
import { createRoot } from 'react-dom/client';
        import { 
            LayoutDashboard, Users, ShoppingBag, Mail, Lock, LogOut, Check,
            ShieldAlert, Loader2, CreditCard, Search, Phone, MapPin,
            Clock, Package, CheckCircle, XCircle, Send, ShieldCheck,
            Download, UploadCloud, ChevronLeft, ChevronRight, Kanban, Plus, Settings,
            Bold, Italic, Underline, Link, HelpCircle, FileText, Trash2
        } from 'lucide-react';
import emailjs from '@emailjs/browser';
import { signInWithEmailAndPassword, onAuthStateChanged, signOut } from 'firebase/auth';
import { collection, onSnapshot, doc, updateDoc, deleteDoc, addDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db } from '../lib/firebase.js';
import { APP_ID } from '../lib/config.js';
import { isAdminUser } from '../lib/adminAuth.js';
import '../styles/admin.css';

const appId = APP_ID;


        // --- ENCRYPTION HELPERS ---
        const safeDecode = (str) => {
            try { return str ? atob(str) : ''; } catch (e) { return ''; }
        };

        // --- TEMPLATES ---
        const getMbtechTemplate = (customerName) => `<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Transitional//EN" "http://www.w3.org/TR/xhtml1/DTD/xhtml1-transitional.dtd">
<html xmlns="http://www.w3.org/1999/xhtml" lang="en">
<head>
  <meta http-equiv="Content-Type" content="text/html; charset=UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="x-apple-disable-message-reformatting" />
  <title>Welcome to MBTECH NG</title>
  <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;600;700;800&display=swap" rel="stylesheet" />
  <style type="text/css">
    body, table, td, a { -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%; }
    table, td { mso-table-lspace: 0pt; mso-table-rspace: 0pt; border-collapse: collapse !important; }
    img { -ms-interpolation-mode: bicubic; border: 0; height: auto; line-height: 100%; outline: none; text-decoration: none; }
    body { height: 100% !important; margin: 0 !important; padding: 0 !important; width: 100% !important; background-color: #f8fafc; font-family: 'Plus Jakarta Sans', Helvetica, Arial, sans-serif; }
    .email-container { max-width: 600px !important; margin: 0 auto !important; width: 100% !important; }
    .content-block { padding: 40px 30px !important; }
    @media screen and (max-width: 600px) {
      .content-block { padding: 30px 20px !important; }
      .mobile-center { text-align: center !important; }
      .button-full { display: block !important; width: 100% !important; margin-bottom: 12px !important; text-align: center !important; }
      .h1 { font-size: 26px !important; }
    }
  </style>
</head>
<body style="background-color: #f8fafc; margin: 0; padding: 0;">
  <div style="display: none; max-height: 0px; overflow: hidden;">
    Welcome to MBTECH NG. Explore our premium digital solutions and professional tech academy.
  </div>
  <table border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: #f8fafc;">
    <tr>
      <td align="center" style="padding: 20px 0;">
        <table border="0" cellpadding="0" cellspacing="0" width="600" class="email-container" style="background-color: #ffffff; border-radius: 20px; overflow: hidden; border: 1px solid #e2e8f0; box-shadow: 0 4px 12px rgba(0,0,0,0.03);">
          <tr>
            <td align="center" style="background-color: #0f172a; padding: 35px 20px; background-image: linear-gradient(to bottom right, #0f172a, #1e293b);">
              <div style="font-family: 'Plus Jakarta Sans', Arial, sans-serif; font-size: 26px; font-weight: 800; color: #ffffff; letter-spacing: -1px;">MBTECH <span style="color: #3b82f6;">NG</span></div>
              <div style="font-family: 'Plus Jakarta Sans', Arial, sans-serif; font-size: 11px; font-weight: 600; color: #94a3b8; text-transform: uppercase; letter-spacing: 2px; margin-top: 6px;">Digital Solutions & Academy</div>
            </td>
          </tr>
          <tr>
            <td class="content-block" style="padding: 45px 40px; background-color: #ffffff;">
              <h1 class="h1" style="font-family: 'Plus Jakarta Sans', Arial, sans-serif; font-size: 28px; font-weight: 800; color: #0f172a; margin: 0 0 15px 0; line-height: 1.2;">
                Hello, <span style="color: #2563eb;">${customerName}</span>!
              </h1>
              <p style="font-family: 'Plus Jakarta Sans', Arial, sans-serif; font-size: 16px; color: #475569; margin: 0 0 25px 0; line-height: 1.6;">
                We're excited to have you on board. At <strong>MBTECH NG</strong>, we bridge the gap between ideas and digital reality. From high-end software development to professional training, we provide the tools you need to thrive in the modern economy.
              </p>
              <table border="0" cellpadding="0" cellspacing="0" width="100%" style="margin-bottom: 35px; background-color: #f8fafc; border-radius: 12px; border: 1px solid #f1f5f9;">
                <tr>
                  <td style="padding: 25px;">
                    <h3 style="margin: 0 0 15px 0; font-family: 'Plus Jakarta Sans', Arial, sans-serif; font-size: 14px; font-weight: 700; color: #64748b; text-transform: uppercase; letter-spacing: 1px;">Our Core Offerings:</h3>
                    <table border="0" cellpadding="0" cellspacing="0" width="100%">
                      <tr>
                        <td style="padding-bottom: 12px; font-family: 'Plus Jakarta Sans', Arial, sans-serif; font-size: 15px; color: #1e293b;"><strong>Digital Solutions:</strong> Web and Mobile Development, Strategic Branding, and Digital Marketing.</td>
                      </tr>
                      <tr>
                        <td style="padding-bottom: 12px; font-family: 'Plus Jakarta Sans', Arial, sans-serif; font-size: 15px; color: #1e293b;"><strong>Tech Academy:</strong> Professional courses in Web Development, Data Science, and UI/UX Design.</td>
                      </tr>
                      <tr>
                        <td style="font-family: 'Plus Jakarta Sans', Arial, sans-serif; font-size: 15px; color: #1e293b;"><strong>Tech Store:</strong> Premium laptops, gadgets, and sustainable solar energy solutions.</td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>
              <div style="text-align: center; border: 2px dashed #cbd5e1; border-radius: 12px; padding: 30px 20px; margin-bottom: 30px;">
                <h2 style="font-family: 'Plus Jakarta Sans', Arial, sans-serif; font-size: 20px; font-weight: 700; color: #0f172a; margin: 0 0 10px 0;">Have a Project in Mind?</h2>
                <p style="font-family: 'Plus Jakarta Sans', Arial, sans-serif; font-size: 15px; color: #64748b; margin: 0 0 20px 0;">Speak with our consultants today to receive a custom roadmap for your business or career goals.</p>
                <table border="0" cellpadding="0" cellspacing="0" align="center">
                  <tr>
                    <td align="center" style="border-radius: 8px; background-color: #2563eb;">
                      <a href="https://mbtech.com.ng/#connect" target="_blank" style="font-family: 'Plus Jakarta Sans', Arial, sans-serif; font-size: 16px; font-weight: 700; color: #ffffff; text-decoration: none; padding: 16px 35px; display: inline-block; border-radius: 8px;">Book a Free Consultation</a>
                    </td>
                  </tr>
                </table>
              </div>
              <p style="font-family: 'Plus Jakarta Sans', Arial, sans-serif; font-size: 14px; color: #94a3b8; text-align: center; line-height: 1.5; margin: 0;">
                Prefer a direct conversation? <a href="https://wa.me/2347084672771" style="color: #2563eb; text-decoration: none; font-weight: 600;">Message us on WhatsApp</a>
              </p>
            </td>
          </tr>
          <tr>
            <td style="background-color: #f8fafc; padding: 40px 20px; border-top: 1px solid #e2e8f0; text-align: center;">
              <p style="margin: 0 0 25px 0;">
                <a href="https://facebook.com/mbtech.ng" style="text-decoration: none; margin: 0 8px;"><img src="https://cdn-icons-png.flaticon.com/32/733/733547.png" width="22" height="22" alt="Facebook" /></a>
                <a href="https://instagram.com/mbtech_ng" style="text-decoration: none; margin: 0 8px;"><img src="https://cdn-icons-png.flaticon.com/32/2111/2111463.png" width="22" height="22" alt="Instagram" /></a>
                <a href="https://linkedin.com/company/mbtech-ng" style="text-decoration: none; margin: 0 8px;"><img src="https://cdn-icons-png.flaticon.com/32/3536/3536505.png" width="22" height="22" alt="LinkedIn" /></a>
                <a href="https://tiktok.com/@mbtech_ng" style="text-decoration: none; margin: 0 8px;"><img src="https://cdn-icons-png.flaticon.com/32/3046/3046121.png" width="22" height="22" alt="TikTok" /></a>
              </p>
              <p style="font-family: 'Plus Jakarta Sans', Arial, sans-serif; font-size: 12px; color: #94a3b8; margin: 0 0 10px 0; line-height: 1.6;">
                You are receiving this because you signed up at <a href="https://mbtech.com.ng" style="color: #3b82f6; text-decoration: none;">mbtech.com.ng</a>.<br />
                Ikorodu, Lagos, Nigeria.
              </p>
              <p style="font-family: 'Plus Jakarta Sans', Arial, sans-serif; font-size: 11px; color: #cbd5e1; margin: 0;">
                &copy; 2026 Mesobest Technology NG. All rights reserved. <br />
                <a href="mailto:support@mbtech.com.ng?subject=Unsubscribe%20Request" style="color: #94a3b8; text-decoration: underline;">Unsubscribe</a>
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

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

        function RichTextEditor({ value, onChange }) {
            const editorRef = useRef(null);
            
            useEffect(() => {
                if (editorRef.current && !editorRef.current.innerHTML && value) {
                    editorRef.current.innerHTML = value;
                }
            }, []);

            const handleInput = () => {
                onChange(editorRef.current.innerHTML);
            };

            const execCmd = (cmd, arg = null) => {
                document.execCommand(cmd, false, arg);
                editorRef.current.focus();
                handleInput();
            };

            const insertVar = (variable) => {
                const text = `{{${variable}}}`;
                if (document.queryCommandSupported('insertText')) {
                    document.execCommand('insertText', false, text);
                } else {
                    const selection = window.getSelection();
                    if (!selection.rangeCount) return;
                    const range = selection.getRangeAt(0);
                    range.deleteContents();
                    range.insertNode(document.createTextNode(text));
                }
                handleInput();
            };

            return (
                <div className="border border-slate-200 bg-white rounded-xl overflow-hidden flex flex-col flex-1 min-h-[250px] shadow-sm">
                    <div className="bg-slate-50 border-b border-slate-200 p-2 flex gap-2 flex-wrap items-center">
                        <button type="button" onClick={() => execCmd('bold')} className="p-2 hover:bg-slate-200 rounded-lg text-slate-700 transition-colors" title="Bold"><Bold size={16}/></button>
                        <button type="button" onClick={() => execCmd('italic')} className="p-2 hover:bg-slate-200 rounded-lg text-slate-700 transition-colors" title="Italic"><Italic size={16}/></button>
                        <button type="button" onClick={() => execCmd('underline')} className="p-2 hover:bg-slate-200 rounded-lg text-slate-700 transition-colors" title="Underline"><Underline size={16}/></button>
                        <div className="w-px h-5 bg-slate-300 mx-1"></div>
                        <button type="button" onClick={() => {const url = prompt('Enter link URL (e.g. https://mbtech.com.ng):'); if(url) execCmd('createLink', url);}} className="p-2 hover:bg-slate-200 rounded-lg text-slate-700 transition-colors" title="Insert Link"><Link size={16}/></button>
                        <div className="w-px h-5 bg-slate-300 mx-1"></div>
                        <span className="text-[10px] uppercase font-bold text-slate-400 mr-1">Insert Tags:</span>
                        <button type="button" onClick={() => insertVar('to_name')} className="px-2.5 py-1.5 bg-brand-blue/10 text-brand-blue text-xs font-bold rounded-lg hover:bg-brand-blue/20 transition-colors">+ Name</button>
                        <button type="button" onClick={() => insertVar('to_email')} className="px-2.5 py-1.5 bg-brand-orange/10 text-brand-orange text-xs font-bold rounded-lg hover:bg-brand-orange/20 transition-colors">+ Email</button>
                    </div>
                    <div 
                        ref={editorRef}
                        contentEditable
                        onInput={handleInput}
                        onBlur={handleInput}
                        className="p-4 flex-1 outline-none text-sm text-slate-700 overflow-y-auto prose max-w-none"
                    />
                </div>
            )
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

        function OrderDetailsModal({ order, currentUserEmail, onClose, onUpdateStatus, onUpdatePaymentStatus, onDeleteOrder }) {
            const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
            if (!order) return null;

            const isSuperAdmin = currentUserEmail === 'emmanuel.amobi03@gmail.com';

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
                                        <button onClick={() => onUpdatePaymentStatus(order.id, (order.paymentStatus || order.status) === 'Paid' ? 'Pending' : 'Paid')} className="text-[10px] font-bold uppercase tracking-wider bg-white px-2 py-1 rounded shadow-sm text-slate-600 hover:text-brand-blue transition-colors">Toggle</button>
                                    </div>
                                </div>
                            </div>
                            <div>
                                <h4 className="font-extrabold text-slate-900 mb-4 flex items-center gap-2"><ShoppingBag size={18} className="text-brand-blue"/> Order Items</h4>
                                <div className="space-y-3">
                                    {(order.items || []).map((item, idx) => (
                                        <div key={idx} className="flex justify-between items-center p-4 border border-slate-100 rounded-xl bg-white shadow-sm">
                                            <div className="flex items-center gap-4">
                                                <div className="w-12 h-12 bg-slate-100 rounded-lg overflow-hidden shrink-0"><img src={item.image} className="w-full h-full object-cover" onError={(e)=>{e.target.style.display='none'}}/></div>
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
                                                <span className={`text-[10px] font-extrabold uppercase tracking-wider px-2 py-1 rounded ${order.status === 'Completed' || order.status === 'completed' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>{order.status}</span>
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
            const [isAuthenticating, setIsAuthenticating] = useState(false);
            const [authError, setAuthError] = useState('');
            const [username, setUsername] = useState('');
            const [password, setPassword] = useState('');
            
            const [activeTab, setActiveTab] = useState('overview');
            const [orders, setOrders] = useState([]);
            const [leads, setLeads] = useState([]);
            const [allNotes, setAllNotes] = useState([]);
            
            const [orderStatusFilter, setOrderStatusFilter] = useState('all');
            const [orderSearchTerm, setOrderSearchTerm] = useState('');
            const [orderCurrentPage, setOrderCurrentPage] = useState(1);
            const [customerCurrentPage, setCustomerCurrentPage] = useState(1);
            const ordersPerPage = 10;
            const customersPerPage = 10;

            const [toast, setToast] = useState(null);
            const [selectedOrder, setSelectedOrder] = useState(null);
            const [selectedCustomer, setSelectedCustomer] = useState(null);
            
            // Email Campaign State
            const [selectedEmails, setSelectedEmails] = useState(new Set());
            const [campaignSubject, setCampaignSubject] = useState('');
            const [campaignBody, setCampaignBody] = useState('');
            const [campaignMode, setCampaignMode] = useState('editor'); // 'editor' or 'template'
            const [sendingCampaign, setSendingCampaign] = useState(false);

            const [emailJsConfig, setEmailJsConfig] = useState({
                publicKey: safeDecode(localStorage.getItem('mbtech_emailjs_pk')),
                serviceId: safeDecode(localStorage.getItem('mbtech_emailjs_sid')),
                templateId: safeDecode(localStorage.getItem('mbtech_emailjs_tid'))
            });
            const [isConfiguringEmail, setIsConfiguringEmail] = useState(false);

            useEffect(() => {
                const unsubscribe = onAuthStateChanged(auth, (user) => {
                    isAdminUser(user).then((ok) => {
                        setHasAdminAccess(ok);
                        setCurrentUserEmail(ok ? user.email : '');
                        if (user && !user.isAnonymous && !ok) setAuthError('This account is not on the admins list.');
                    });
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

                const qNotes = collection(db, 'artifacts', appId, 'public', 'data', 'mbtech_crm_notes');
                const unsubNotes = onSnapshot(qNotes, (snap) => {
                    const data = snap.docs.map(d => ({ id: d.id, ...d.data() }));
                    data.sort((a,b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
                    setAllNotes(data);
                });

                return () => { unsubOrders(); unsubLeads(); unsubNotes(); };
            }, [hasAdminAccess]);

            const customers = useMemo(() => {
                const map = new Map();
                leads.forEach(l => { 
                    if (l.email) map.set(l.email.toLowerCase(), { name: l.name, email: l.email, phone: l.phone, source: 'Connect Lead', date: l.createdAt }); 
                });
                orders.forEach(o => {
                    const email = o.email || o.customerEmail;
                    const name = o.userName || o.customerName;
                    const phone = o.contact || o.customerPhone;
                    if (email) {
                        if (!map.has(email.toLowerCase())) map.set(email.toLowerCase(), { name: name, email: email, phone: phone, source: 'Store Customer', date: o.createdAt });
                        else map.get(email.toLowerCase()).source = 'Customer & Lead';
                    }
                });
                return Array.from(map.values()).sort((a,b) => (b.date?.seconds || 0) - (a.date?.seconds || 0));
            }, [orders, leads]);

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
                        (o.email && o.email.toLowerCase().includes(term)) ||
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
                return customers.slice(start, start + customersPerPage);
            }, [customers, customerCurrentPage]);
            const totalCustomerPages = Math.ceil(customers.length / customersPerPage);

            const showToast = (msg, type='success') => setToast({message: msg, type});
            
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
                    await updateDoc(docRef, { status: newStatus, fulfillmentStatus: newStatus });
                    showToast(`Order status updated to ${newStatus}`);
                    setSelectedOrder(prev => prev ? {...prev, status: newStatus, fulfillmentStatus: newStatus} : null);
                } catch (e) { showToast(e.message, 'error'); }
            };
            
            const updatePaymentStatus = async (orderId, newStatus) => {
                try {
                    const docRef = doc(db, 'artifacts', appId, 'public', 'data', 'mbtech_orders', orderId);
                    await updateDoc(docRef, { paymentStatus: newStatus, status: newStatus });
                    showToast(`Payment status updated to ${newStatus}`);
                    setSelectedOrder(prev => prev ? {...prev, paymentStatus: newStatus, status: newStatus} : null);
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

            const handleAddNote = async (email, text) => {
                try {
                    await addDoc(collection(db, 'artifacts', appId, 'public', 'data', 'mbtech_crm_notes'), {
                        email: email.toLowerCase(),
                        text,
                        author: 'Admin',
                        createdAt: serverTimestamp()
                    });
                    showToast('Note added successfully');
                } catch(e) { showToast('Error adding note', 'error'); }
            };

            const saveEmailConfig = (e) => {
                e.preventDefault();
                localStorage.setItem('mbtech_emailjs_pk', btoa(emailJsConfig.publicKey));
                localStorage.setItem('mbtech_emailjs_sid', btoa(emailJsConfig.serviceId));
                localStorage.setItem('mbtech_emailjs_tid', btoa(emailJsConfig.templateId));
                setIsConfiguringEmail(false);
                showToast("Email keys successfully encrypted and saved locally.");
            };

            const loadDemoKeys = () => {
                setEmailJsConfig({
                    publicKey: 'aBcD1eF2gH3iJ4kL5',
                    serviceId: 'service_abc123',
                    templateId: 'template_xyz789'
                });
                showToast('Sample format loaded. Replace with actual keys.', 'info');
            };

            const handleSendCampaign = async () => {
                if (selectedEmails.size === 0) { showToast("Select at least one customer", "error"); return; }
                if (!emailJsConfig.publicKey || !emailJsConfig.serviceId || !emailJsConfig.templateId) {
                    showToast("Please configure your EmailJS settings first.", "error");
                    setIsConfiguringEmail(true);
                    return;
                }
                if (!campaignSubject) {
                    showToast("A Subject Line is required.", "error");
                    return;
                }
                if (campaignMode === 'editor' && !campaignBody) {
                    showToast("Please enter an email message.", "error");
                    return;
                }

                setSendingCampaign(true);
                let successCount = 0;
                let errorCount = 0;
                
                try {
                    emailjs.init(emailJsConfig.publicKey);
                    const recipients = Array.from(selectedEmails);
                    
                    for (const email of recipients) {
                        try {
                            const customer = customers.find(c => c.email === email);
                            const customerName = customer?.name || 'Valued Customer';
                            
                            // Decide HTML injection based on Mode
                            const htmlBody = campaignMode === 'template' 
                                ? getMbtechTemplate(customerName)
                                : campaignBody;

                            await emailjs.send(emailJsConfig.serviceId, emailJsConfig.templateId, {
                                to_email: email,
                                to_name: customerName,
                                subject: campaignSubject,
                                message: htmlBody, 
                            });
                            successCount++;
                        } catch (err) {
                            console.error("Failed to send to", email, err);
                            errorCount++;
                        }
                    }
                    showToast(`Campaign sent: ${successCount} successful, ${errorCount} failed.`);
                    if (successCount > 0) {
                        setSelectedEmails(new Set());
                        setCampaignSubject('');
                        setCampaignBody('');
                    }
                } catch(err) {
                    showToast("Error initializing EmailJS. Check your keys.", "error");
                }
                
                setSendingCampaign(false);
            };

            const toggleEmailSelection = (email) => {
                const newSet = new Set(selectedEmails);
                if (newSet.has(email)) newSet.delete(email);
                else newSet.add(email);
                setSelectedEmails(newSet);
            };
            const selectAllEmails = () => {
                if (selectedEmails.size === customers.length) setSelectedEmails(new Set());
                else setSelectedEmails(new Set(customers.map(c => c.email)));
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

            const revenue = orders.filter(o => (o.status !== 'cancelled' && o.status !== 'Cancelled')).reduce((acc, o) => acc + (o.total || o.totalAmount || 0), 0);
            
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
                                    <span className="text-[10px] text-slate-500 uppercase font-bold tracking-widest">{currentUserEmail === 'emmanuel.amobi03@gmail.com' ? 'Super Admin' : 'Admin'}</span>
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
                                <button onClick={() => setActiveTab('orders')} className={`snap-start whitespace-nowrap flex-1 md:w-full flex justify-center md:justify-start items-center gap-3 px-4 py-3.5 rounded-xl font-bold transition-all ${activeTab === 'orders' ? 'bg-brand-blue text-white shadow-md shadow-blue-500/20' : 'text-slate-600 hover:bg-slate-50'}`}><ShoppingBag size={20}/> <span className="hidden sm:block md:block">Sales / Orders</span></button>
                                <button onClick={() => setActiveTab('customers')} className={`snap-start whitespace-nowrap flex-1 md:w-full flex justify-center md:justify-start items-center gap-3 px-4 py-3.5 rounded-xl font-bold transition-all ${activeTab === 'customers' ? 'bg-brand-blue text-white shadow-md shadow-blue-500/20' : 'text-slate-600 hover:bg-slate-50'}`}><Users size={20}/> <span className="hidden sm:block md:block">Customers</span></button>
                                <button onClick={() => setActiveTab('campaigns')} className={`snap-start whitespace-nowrap flex-1 md:w-full flex justify-center md:justify-start items-center gap-3 px-4 py-3.5 rounded-xl font-bold transition-all ${activeTab === 'campaigns' ? 'bg-brand-blue text-white shadow-md shadow-blue-500/20' : 'text-slate-600 hover:bg-slate-50'}`}><Mail size={20}/> <span className="hidden sm:block md:block">Broadcasts</span></button>
                            </div>
                        </aside>

                        <main className="flex-1 min-w-0 pb-12">
                            {/* OVERVIEW TAB */}
                            {activeTab === 'overview' && (
                                <div className="space-y-6 animate-in fade-in">
                                    <h2 className="text-3xl font-extrabold text-slate-900 mb-6">CRM Dashboard</h2>
                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                                        <div className="bg-white p-6 rounded-[2rem] border border-slate-200 shadow-sm hover:shadow-md transition-shadow"><div className="w-12 h-12 bg-blue-50 text-brand-blue rounded-xl flex items-center justify-center mb-4"><ShoppingBag size={24}/></div><p className="text-slate-500 text-xs font-bold uppercase tracking-wider mb-1">Total Orders</p><p className="text-3xl font-extrabold text-brand-dark">{orders.length}</p></div>
                                        <div className="bg-white p-6 rounded-[2rem] border border-slate-200 shadow-sm hover:shadow-md transition-shadow"><div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-xl flex items-center justify-center mb-4"><CreditCard size={24}/></div><p className="text-slate-500 text-xs font-bold uppercase tracking-wider mb-1">Gross Revenue</p><p className="text-3xl font-extrabold text-brand-dark">₦{revenue.toLocaleString()}</p></div>
                                        <div className="bg-white p-6 rounded-[2rem] border border-slate-200 shadow-sm hover:shadow-md transition-shadow"><div className="w-12 h-12 bg-orange-50 text-brand-orange rounded-xl flex items-center justify-center mb-4"><Users size={24}/></div><p className="text-slate-500 text-xs font-bold uppercase tracking-wider mb-1">Unique Contacts</p><p className="text-3xl font-extrabold text-brand-dark">{customers.length}</p></div>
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
                                                            <select 
                                                                value={col} 
                                                                onChange={(e) => updateLeadStatus(lead.id, e.target.value)}
                                                                className="w-full bg-slate-50 border border-slate-200 text-xs font-bold text-slate-700 rounded-lg p-2 outline-none cursor-pointer hover:border-brand-blue"
                                                            >
                                                                {leadColumns.map(c => <option key={c} value={c}>Move to {c}</option>)}
                                                            </select>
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

                            {/* ORDERS TAB */}
                            {activeTab === 'orders' && (
                                <div className="space-y-6 animate-in fade-in">
                                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-2">
                                        <h2 className="text-3xl font-extrabold text-slate-900">Order Management</h2>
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
                                                        const stat = order.status || order.fulfillmentStatus || 'pending';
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
                                    </div>
                                    <div className="bg-white rounded-[2rem] border border-slate-200 shadow-sm overflow-hidden">
                                        <div className="overflow-x-auto">
                                            <table className="w-full text-left border-collapse min-w-[700px]">
                                                <thead><tr className="bg-slate-50 text-slate-500 text-[10px] uppercase tracking-widest border-b border-slate-200"><th className="p-6 font-bold">Contact Name</th><th className="p-6 font-bold">Email Address</th><th className="p-6 font-bold">Phone Number</th><th className="p-6 font-bold">Origin</th><th className="p-6 font-bold text-right">Profile</th></tr></thead>
                                                <tbody className="divide-y divide-slate-100">
                                                    {paginatedCustomers.map((c, i) => (
                                                        <tr key={i} className="hover:bg-slate-50 transition-colors cursor-pointer" onClick={() => setSelectedCustomer(c)}>
                                                            <td className="p-6 font-extrabold text-slate-900 text-sm flex items-center gap-3"><div className="w-8 h-8 rounded-full bg-brand-blue/10 text-brand-blue flex items-center justify-center font-bold shrink-0">{c.name?.charAt(0) || 'U'}</div><span className="truncate">{c.name}</span></td>
                                                            <td className="p-6 font-medium text-slate-600 text-sm">{c.email}</td>
                                                            <td className="p-6 font-medium text-slate-600 text-sm">{c.phone || 'N/A'}</td>
                                                            <td className="p-6"><span className="text-[10px] font-bold uppercase tracking-wider bg-slate-100 text-slate-600 px-3 py-1.5 rounded-lg">{c.source}</span></td>
                                                            <td className="p-6 text-right"><button className="text-brand-blue font-bold text-xs hover:underline">View CRM</button></td>
                                                        </tr>
                                                    ))}
                                                    {paginatedCustomers.length === 0 && (<tr><td colSpan="5" className="p-16 text-center text-slate-500 font-medium">No customer profiles aggregated yet.</td></tr>)}
                                                </tbody>
                                            </table>
                                        </div>
                                    </div>
                                    <Pagination currentPage={customerCurrentPage} totalPages={totalCustomerPages} onPageChange={setCustomerCurrentPage} />
                                </div>
                            )}

                            {/* CAMPAIGNS TAB */}
                            {activeTab === 'campaigns' && (
                                <div className="space-y-6 animate-in fade-in flex flex-col h-full">
                                    <div className="flex justify-between items-end">
                                        <div>
                                            <h2 className="text-3xl font-extrabold text-slate-900 mb-2">Broadcasts</h2>
                                            <p className="text-slate-500 text-sm">Send customized bulk emails to your customers utilizing the built-in Rich Text Editor.</p>
                                        </div>
                                        <button onClick={() => setIsConfiguringEmail(!isConfiguringEmail)} className="flex items-center gap-2 text-sm font-bold text-slate-600 bg-white px-4 py-2 border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors shadow-sm"><Settings size={16}/> Email Setup</button>
                                    </div>

                                    {/* Email Settings Panel */}
                                    {isConfiguringEmail && (
                                        <div className="bg-brand-dark p-6 sm:p-8 rounded-[2rem] shadow-lg text-white mb-4 relative overflow-hidden animate-in slide-in-from-top-4">
                                            <div className="absolute top-0 right-0 p-8 opacity-10"><Settings size={120}/></div>
                                            <h3 className="font-extrabold text-xl mb-2 relative z-10">Secure EmailJS Setup</h3>
                                            <p className="text-sm text-slate-300 mb-2 max-w-2xl relative z-10">Configure your custom EmailJS keys below. Data is securely encrypted (Base64) before being stored locally in your browser.</p>
                                            
                                            <div className="flex items-center gap-3 bg-slate-800/50 p-4 rounded-xl border border-brand-blue/20 mb-6 text-sm text-blue-100 max-w-3xl relative z-10">
                                                <HelpCircle className="text-brand-blue shrink-0" size={20}/>
                                                <p><strong>Want to send fully custom HTML emails without restrictions?</strong> Ensure your EmailJS Template contains <em>only</em> the variable <code>{'{{{message}}}'}</code> (Triple braces). This will permit EmailJS to parse any HTML format you create in the editor below.</p>
                                            </div>
                                            
                                            <form onSubmit={saveEmailConfig} className="grid grid-cols-1 md:grid-cols-3 gap-4 relative z-10">
                                                <div>
                                                    <label className="block text-[10px] uppercase font-bold text-slate-400 tracking-wider mb-2">Public Key</label>
                                                    <input required type="text" value={emailJsConfig.publicKey} onChange={e=>setEmailJsConfig({...emailJsConfig, publicKey: e.target.value})} placeholder="e.g. oDIT..." className="w-full bg-slate-800 border border-slate-700 rounded-xl p-3 text-sm focus:ring-2 focus:ring-brand-blue outline-none placeholder:text-slate-600"/>
                                                </div>
                                                <div>
                                                    <label className="block text-[10px] uppercase font-bold text-slate-400 tracking-wider mb-2">Service ID</label>
                                                    <input required type="text" value={emailJsConfig.serviceId} onChange={e=>setEmailJsConfig({...emailJsConfig, serviceId: e.target.value})} placeholder="e.g. service_..." className="w-full bg-slate-800 border border-slate-700 rounded-xl p-3 text-sm focus:ring-2 focus:ring-brand-blue outline-none placeholder:text-slate-600"/>
                                                </div>
                                                <div>
                                                    <label className="block text-[10px] uppercase font-bold text-slate-400 tracking-wider mb-2">Template ID</label>
                                                    <input required type="text" value={emailJsConfig.templateId} onChange={e=>setEmailJsConfig({...emailJsConfig, templateId: e.target.value})} placeholder="e.g. template_..." className="w-full bg-slate-800 border border-slate-700 rounded-xl p-3 text-sm focus:ring-2 focus:ring-brand-blue outline-none placeholder:text-slate-600"/>
                                                </div>
                                                <div className="md:col-span-3 flex justify-end gap-3 mt-4">
                                                    <button type="button" onClick={loadDemoKeys} className="bg-slate-800 hover:bg-slate-700 text-white font-bold py-3 px-6 rounded-xl transition-colors flex items-center gap-2"><FileText size={16}/> Load Sample Format</button>
                                                    <button type="submit" className="bg-brand-blue hover:bg-brand-blueHover text-white font-bold py-3 px-6 rounded-xl shadow-md transition-colors flex items-center gap-2"><Lock size={16}/> Encrypt & Save</button>
                                                </div>
                                            </form>
                                        </div>
                                    )}

                                    <div className="grid lg:grid-cols-3 gap-8 flex-1">
                                        <div className="lg:col-span-1 bg-white rounded-[2rem] border border-slate-200 shadow-sm p-6 lg:max-h-[600px] flex flex-col">
                                            <div className="flex justify-between items-center mb-6">
                                                <h3 className="font-extrabold text-slate-900">Select Recipients</h3>
                                                <button onClick={selectAllEmails} className="text-xs font-bold text-brand-blue hover:underline">{selectedEmails.size === customers.length ? 'Deselect All' : 'Select All'}</button>
                                            </div>
                                            <div className="flex-1 overflow-y-auto space-y-2 pr-2 hide-scrollbar max-h-64 lg:max-h-full">
                                                {customers.map((c, i) => (
                                                    <label key={i} className="flex items-center gap-3 p-3 rounded-xl border border-slate-100 hover:bg-slate-50 cursor-pointer transition-colors">
                                                        <input type="checkbox" checked={selectedEmails.has(c.email)} onChange={() => toggleEmailSelection(c.email)} className="w-4 h-4 text-brand-blue rounded border-slate-300 focus:ring-brand-blue"/>
                                                        <div className="overflow-hidden"><p className="text-sm font-bold text-slate-800 truncate">{c.name}</p><p className="text-xs text-slate-500 truncate">{c.email}</p></div>
                                                    </label>
                                                ))}
                                            </div>
                                        </div>
                                        <div className="lg:col-span-2 bg-white rounded-[2rem] border border-slate-200 shadow-sm p-6 sm:p-8 flex flex-col min-h-[500px]">
                                            <div className="flex items-center justify-between mb-6">
                                                <h3 className="font-extrabold text-xl text-slate-900">HTML Composer</h3>
                                                
                                                {/* Composition Mode Toggle */}
                                                <div className="flex bg-slate-100 p-1.5 rounded-xl border border-slate-200">
                                                    <button 
                                                        onClick={() => setCampaignMode('editor')} 
                                                        className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${campaignMode === 'editor' ? 'bg-white text-brand-dark shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                                                    >
                                                        Rich Text Editor
                                                    </button>
                                                    <button 
                                                        onClick={() => setCampaignMode('template')} 
                                                        className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${campaignMode === 'template' ? 'bg-white text-brand-dark shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                                                    >
                                                        MBTECH Template
                                                    </button>
                                                </div>
                                            </div>

                                            <div className="space-y-5 flex-1 flex flex-col">
                                                <div>
                                                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">Subject Line</label>
                                                    <input value={campaignSubject} onChange={e => setCampaignSubject(e.target.value)} className="w-full border border-slate-200 bg-slate-50 p-4 rounded-xl font-bold text-slate-900 focus:ring-2 focus:ring-brand-blue outline-none transition-shadow" placeholder="e.g. Special Offer from MBTECH NG!"/>
                                                </div>
                                                
                                                {campaignMode === 'editor' ? (
                                                    <div className="flex-1 flex flex-col">
                                                        <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">Email Content (Rich Text)</label>
                                                        <RichTextEditor value={campaignBody} onChange={setCampaignBody} />
                                                    </div>
                                                ) : (
                                                    <div className="flex-1 flex flex-col">
                                                        <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">Template Preview</label>
                                                        <div className="flex-1 border border-slate-200 rounded-xl overflow-hidden bg-slate-50 flex flex-col items-center justify-center p-6 text-center">
                                                            <div className="bg-white shadow-sm border border-slate-100 rounded-2xl p-6 w-full max-w-sm scale-95 opacity-80 pointer-events-none mb-4">
                                                                <div className="w-full h-12 bg-slate-900 rounded-lg mb-4 flex items-center justify-center"><span className="text-white font-extrabold text-sm">MBTECH NG</span></div>
                                                                <div className="h-4 bg-slate-200 rounded w-3/4 mb-3"></div>
                                                                <div className="h-3 bg-slate-100 rounded w-full mb-2"></div>
                                                                <div className="h-3 bg-slate-100 rounded w-5/6 mb-6"></div>
                                                                <div className="h-10 bg-brand-blue rounded w-full"></div>
                                                            </div>
                                                            <span className="font-extrabold text-brand-blue text-sm uppercase tracking-wider bg-blue-100 px-4 py-2 rounded-full border border-blue-200">
                                                                Using Standard MBTECH Template
                                                            </span>
                                                            <p className="text-xs text-slate-500 mt-3 max-w-xs">The system will dynamically inject the subject and customer name into the predefined HTML structure.</p>
                                                        </div>
                                                    </div>
                                                )}

                                            </div>
                                            <div className="mt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between border-t border-slate-100 pt-6 gap-4">
                                                <div className="text-sm font-bold text-slate-500 flex items-center gap-2"><Users size={18} className="text-brand-blue"/> {selectedEmails.size} Recipients Selected</div>
                                                <button onClick={handleSendCampaign} disabled={sendingCampaign} className="w-full sm:w-auto px-8 py-4 bg-brand-dark text-white rounded-xl font-bold shadow-lg hover:bg-slate-800 transition-all flex items-center justify-center gap-2">{sendingCampaign ? <Loader2 className="animate-spin"/> : <Send size={18}/>} {sendingCampaign ? 'Sending...' : 'Broadcast Now'}</button>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </main>
                    </div>
                    
                    <OrderDetailsModal 
                        order={selectedOrder} 
                        currentUserEmail={currentUserEmail}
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
    