import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Link } from 'react-router-dom';
import { supabase } from '../supabaseClient';
import { 
  Home,
  LogOut, 
  Users, 
  CheckCircle, 
  Clock, 
  Search,
  Filter,
  MoreVertical,
  Mail,
  Phone,
  Calendar,
  FileText,
  Check,
  X as CloseIcon,
  Eye,
  Receipt,
  Loader2,
  Lock,
  Pencil,
  Trash2,
  Settings,
  User,
  GraduationCap,
  School,
  MessageSquare,
  Camera,
  BookOpen,
  RotateCcw,
  Download,
  FileSpreadsheet
} from 'lucide-react';
import { exportJsonToExcel, exportMultiSheetExcel } from '../utils/exportToExcel';
import FaceRegistration from './FaceRegistration';

const PSS_LOGO = "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/42cb9343-6c24-4522-8ac5-0c27336aff3c/a84f56a0-4104-45b1-8c19-e9d129a3f77f.jpg";

interface Student {
  id: string;
  trust_id: string;
  full_name: string;
  father_name: string;
  mother_name?: string;
  father_mobile?: string;
  mother_mobile?: string;
  dob?: string;
  gender?: string;
  cast?: string;
  email: string;
  mobile_number: string;
  address?: string;
  trust_branch?: string;
  ssc_school?: string;
  ssc_board?: string;
  ssc_year?: number;
  ssc_percentage?: number;
  course_type?: 'diploma' | 'btech' | 'intermediate' | 'degree';
  college_name: string;
  branch: string;
  year_of_joining?: number;
  pin_number?: string;
  diploma_percentage?: number;
  btech_college?: string;
  btech_year?: string;
  btech_branch?: string;
  btech_pin?: string;
  status?: string;
  class_standard?: string;
  photo_url?: string;
  university_name?: string;
  created_at?: string;
}

interface Notice {
  id: string;
  title: string;
  content: string;
  branches: string[];
  created_at: string;
  created_by: string;
}

interface FeeApplication {
  id: string;
  student_id: string;
  full_name: string;
  college_name: string;
  pin_number?: string;
  phone_number?: string;
  email?: string;
  requesting_for: string;
  academic_records?: any[];
  contribution: string;
  file_url: string;
  status: string;
  trust_branch?: string;
  trust_attendance?: string;
  college_attendance?: string;
  academic_year?: string;
  ceep_rank?: string;
  ecet_rank?: string;
  phone_no?: string;
  pin_no?: string;
  date?: string;
  live_trust_attendance?: number | null;
  branch_incharge_comment?: string;
  super_incharge_comment?: string;
  chairman_comment?: string;
  created_at: string;
}

interface Branch {
  id: string;
  name: string;
  latitude?: number;
  longitude?: number;
  radius?: number;
  created_at: string;
}

interface ChairmanDashboardProps {
  students: Student[];
  onLogout: () => void;
  onChangePassword: () => void;
}

export default function ChairmanDashboard({ students, onLogout, onChangePassword }: ChairmanDashboardProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [filter, setFilter] = useState('Logged In');
  const [branchFilter, setBranchFilter] = useState('All');
  const [classFilter, setClassFilter] = useState('All');
  const [yearFilter, setYearFilter] = useState('All');
  const [appFilter, setAppFilter] = useState('pending_chairman');
  const [activeTab, setActiveTab] = useState<'students' | 'applications' | 'attendance' | 'incharges' | 'notices' | 'signup-code' | 'branches'>('students');
  const [signupCode, setSignupCode] = useState<{ code: string | null, expiresAt: string | null }>({ code: null, expiresAt: null });
  const [isGeneratingCode, setIsGeneratingCode] = useState(false);
  const [applications, setApplications] = useState<FeeApplication[]>([]);
  const [attendanceLogs, setAttendanceLogs] = useState<any[]>([]);
  const [studentsList, setStudentsList] = useState<Student[]>([]);
  const [incharges, setIncharges] = useState<any[]>([]);
  const [notices, setNotices] = useState<Notice[]>([]);
  const [editingNotice, setEditingNotice] = useState<Notice | null>(null);
  const [branchesList, setBranchesList] = useState<Branch[]>([]);
  const [isAddingBranch, setIsAddingBranch] = useState(false);
  const [editingBranch, setEditingBranch] = useState<Branch | null>(null);
  const [newBranchData, setNewBranchData] = useState({ name: '', latitude: '', longitude: '', radius: '100' });
  const [selectedApp, setSelectedApp] = useState<FeeApplication | null>(null);
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [studentToDelete, setStudentToDelete] = useState<string | null>(null);
  const [priorQualType, setPriorQualType] = useState<'diploma' | 'intermediate'>('intermediate');
  const [ugQualType, setUgQualType] = useState<'btech' | 'degree'>('btech');
  const lastEditingIdRef = React.useRef<string | null>(null);

  useEffect(() => {
    if (editingStudent) {
      if (editingStudent.id !== lastEditingIdRef.current) {
        lastEditingIdRef.current = editingStudent.id;
        if (editingStudent.course_type === 'diploma') {
          setPriorQualType('diploma');
        } else if (editingStudent.course_type === 'intermediate') {
          setPriorQualType('intermediate');
        } else {
          if (editingStudent.university_name === 'diploma') {
            setPriorQualType('diploma');
          } else if (editingStudent.university_name === 'intermediate') {
            setPriorQualType('intermediate');
          } else {
            const isDip = editingStudent.pin_number && (
              editingStudent.pin_number.toLowerCase().includes('lh') || 
              editingStudent.pin_number.length > 8 ||
              (editingStudent.branch && ['DECE', 'DCME', 'DME', 'DCE', 'DEEE'].some(b => editingStudent.branch?.toUpperCase().includes(b)))
            );
            setPriorQualType(isDip ? 'diploma' : 'intermediate');
          }
        }

        if (editingStudent.course_type === 'degree') {
          setUgQualType('degree');
        } else {
          setUgQualType('btech');
        }
      }
    } else {
      lastEditingIdRef.current = null;
    }
  }, [editingStudent]);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [showAddIncharge, setShowAddIncharge] = useState(false);
  const [showAddNotice, setShowAddNotice] = useState(false);
  const [newIncharge, setNewIncharge] = useState({ email: '', fullName: '', branches: [] as string[], role: 'branch_incharge', password: '' });
  const [newNotice, setNewNotice] = useState({ title: '', content: '', branches: [] as string[] });
  const [isUpdating, setIsUpdating] = useState<string | null>(null);
  const [isFixing, setIsFixing] = useState(false);
  const [approvalComment, setApprovalComment] = useState('');
  const [showApprovalModal, setShowApprovalModal] = useState(false);
  const [showRecapture, setShowRecapture] = useState(false);

  const [isLoadingBranches, setIsLoadingBranches] = useState(true);

  useEffect(() => {
    fetchStudents();
    fetchApplications();
    fetchAttendanceLogs();
    fetchIncharges();
    fetchNotices();
    fetchSignupCode();
    fetchBranches();
  }, []);

  const fetchBranches = async () => {
    setIsLoadingBranches(true);
    try {
      const response = await fetch('/api/branches');
      const data = await response.json();
      if (data.success) {
        setBranchesList(data.branches || []);
      }
    } catch (error) {
      console.error('Failed to fetch branches:', error);
    } finally {
      setIsLoadingBranches(false);
    }
  };

  const handleAddBranch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBranchData.name.trim()) return;
    setIsUpdating('adding-branch');
    try {
      const response = await fetch('/api/branches', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          name: newBranchData.name,
          latitude: newBranchData.latitude ? parseFloat(newBranchData.latitude) : null,
          longitude: newBranchData.longitude ? parseFloat(newBranchData.longitude) : null,
          radius: newBranchData.radius ? parseFloat(newBranchData.radius) : 100
        }),
      });
      const data = await response.json();
      if (data.success) {
        setBranchesList(prev => [...prev, data.branch].sort((a, b) => a.name.localeCompare(b.name)));
        setNewBranchData({ name: '', latitude: '', longitude: '', radius: '100' });
        setIsAddingBranch(false);
        alert('Branch added successfully!');
      } else {
        throw new Error(data.error);
      }
    } catch (error: any) {
      alert('Error adding branch: ' + error.message);
    } finally {
      setIsUpdating(null);
    }
  };

  const handleUpdateBranch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBranch || !editingBranch.name.trim()) return;
    setIsUpdating('updating-branch');
    try {
      const response = await fetch(`/api/branches/${editingBranch.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          name: editingBranch.name,
          latitude: editingBranch.latitude,
          longitude: editingBranch.longitude,
          radius: editingBranch.radius
        }),
      });
      const data = await response.json();
      if (data.success) {
        setBranchesList(prev => prev.map(b => b.id === data.branch.id ? data.branch : b));
        setEditingBranch(null);
        alert('Branch updated successfully!');
      } else {
        throw new Error(data.error);
      }
    } catch (error: any) {
      alert('Error updating branch: ' + error.message);
    } finally {
      setIsUpdating(null);
    }
  };

  const handleDeleteBranch = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to delete branch "${name}"? This might affect students and incharges assigned to this branch.`)) return;
    try {
      const response = await fetch(`/api/branches/${id}`, { method: 'DELETE' });
      const data = await response.json();
      if (data.success) {
        setBranchesList(prev => prev.filter(b => b.id !== id));
        alert('Branch deleted successfully!');
      } else {
        throw new Error(data.error);
      }
    } catch (error: any) {
      alert('Error deleting branch: ' + error.message);
    }
  };

  const fetchSignupCode = async () => {
    try {
      const response = await fetch('/api/get-signup-code');
      const data = await response.json();
      if (data.success) {
        setSignupCode({ code: data.code, expiresAt: data.expiresAt });
      }
    } catch (error) {
      console.error('Failed to fetch signup code:', error);
    }
  };

  const handleGenerateCode = async () => {
    setIsGeneratingCode(true);
    try {
      const response = await fetch('/api/generate-signup-code', { method: 'POST' });
      const data = await response.json();
      if (data.success) {
        setSignupCode({ code: data.code, expiresAt: data.expiresAt });
        alert('New signup code generated successfully!');
      } else {
        throw new Error(data.error);
      }
    } catch (error: any) {
      alert('Error generating code: ' + error.message);
    } finally {
      setIsGeneratingCode(null);
    }
  };

  const fetchNotices = async () => {
    try {
      const { data, error } = await supabase
        .from('notices')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setNotices(data || []);
    } catch (error) {
      console.error('Failed to fetch notices:', error);
    }
  };

  const fetchIncharges = async () => {
    try {
      const { data, error } = await supabase
        .from('incharges')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setIncharges(data || []);
    } catch (error) {
      console.error('Failed to fetch incharges:', error);
    }
  };

  const handleAddIncharge = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsUpdating('adding-incharge');
    try {
      const response = await fetch('/api/create-incharge', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...newIncharge,
          branch: newIncharge.branches.join(', '),
          role: newIncharge.role || 'branch_incharge'
        }),
      });

      const data = await response.json();
      if (!data.success) throw new Error(data.error || 'Failed to create incharge');

      alert('Incharge account created successfully!');
      setShowAddIncharge(false);
      setNewIncharge({ email: '', fullName: '', branches: [], role: 'branch_incharge', password: '' });
      fetchIncharges();
    } catch (error: any) {
      console.error('Add incharge error:', error);
      alert('Error: ' + error.message);
    } finally {
      setIsUpdating(null);
    }
  };

  const handleAddNotice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newNotice.branches.length === 0) {
      alert('Please select at least one branch.');
      return;
    }
    setIsUpdating('adding-notice');
    try {
      const { data: { user } } = await supabase.auth.getUser();
      const { error } = await supabase
        .from('notices')
        .insert([{
          title: newNotice.title,
          content: newNotice.content,
          branches: newNotice.branches,
          created_by: user?.email
        }]);

      if (error) throw error;

      alert('Notice added successfully!');
      setShowAddNotice(false);
      setNewNotice({ title: '', content: '', branches: [] });
      fetchNotices();
    } catch (error: any) {
      console.error('Add notice error:', error);
      alert('Error adding notice: ' + error.message);
    } finally {
      setIsUpdating(null);
    }
  };

  const handleUpdateNotice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingNotice) return;
    if (editingNotice.branches.length === 0) {
      alert('Please select at least one branch.');
      return;
    }
    setIsUpdating('updating-notice');
    try {
      const { error } = await supabase
        .from('notices')
        .update({
          title: editingNotice.title,
          content: editingNotice.content,
          branches: editingNotice.branches,
        })
        .eq('id', editingNotice.id);

      if (error) throw error;

      alert('Notice updated successfully!');
      setNotices(prev => prev.map(n => n.id === editingNotice.id ? { ...n, ...editingNotice } : n));
      setEditingNotice(null);
      fetchNotices();
    } catch (error: any) {
      console.error('Update notice error:', error);
      alert('Error updating notice: ' + error.message);
    } finally {
      setIsUpdating(null);
    }
  };

  const handleDeleteNotice = async (id: string) => {
    if (!confirm('Are you sure you want to delete this notice?')) return;
    try {
      const { error } = await supabase
        .from('notices')
        .delete()
        .eq('id', id);

      if (error) throw error;
      setNotices(prev => prev.filter(n => n.id !== id));
    } catch (error: any) {
      alert('Error deleting notice: ' + error.message);
    }
  };

  const handleDeleteIncharge = async (id: string, email: string) => {
    if (!window.confirm(`Are you sure you want to delete incharge ${email}?`)) return;

    try {
      const response = await fetch(`/api/delete-incharge`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, email }),
      });

      const data = await response.json();
      if (!data.success) throw new Error(data.error || 'Failed to delete incharge');

      setIncharges(prev => prev.filter(i => i.id !== id));
      alert('Incharge deleted successfully!');
    } catch (error: any) {
      console.error('Delete incharge error:', error);
      alert('Error: ' + error.message);
    }
  };

  const handleLogoutClick = () => {
    setShowLogoutConfirm(true);
  };

  const confirmLogout = () => {
    setShowLogoutConfirm(false);
    onLogout();
  };

  const fetchStudents = async () => {
    try {
      const { data, error } = await supabase
        .from('students')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setStudentsList(data || []);
    } catch (error) {
      console.error('Failed to fetch students:', error);
    }
  };

  const fetchAttendanceLogs = async () => {
    try {
      const { data, error } = await supabase
        .from('attendance')
        .select('*, students(full_name, trust_id, college_name)')
        .gte('created_at', new Date().toISOString().split('T')[0])
        .order('created_at', { ascending: false });

      if (error) throw error;
      setAttendanceLogs(data || []);
    } catch (error) {
      console.error('Failed to fetch attendance logs:', error);
    }
  };

  const fetchApplications = async () => {
    try {
      const { data, error } = await supabase
        .from('applications')
        .select('*, students!applications_student_id_fkey(trust_attendance_percentage)')
        .order('created_at', { ascending: false });

      if (error) {
        // Fallback without join
        const { data: fallback, error: e2 } = await supabase
          .from('applications').select('*').order('created_at', { ascending: false });
        if (e2) throw e2;
        setApplications(fallback || []);
        return;
      }

      const enriched = (data || []).map((app: any) => ({
        ...app,
        live_trust_attendance: app.students?.trust_attendance_percentage ?? null,
      }));
      setApplications(enriched);
    } catch (error) {
      console.error('Failed to fetch applications:', error);
    }
  };

  const filteredBranches = branchesList.filter(branch => 
    branch.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getBranchStats = (branchName: string) => {
    const studentsInBranch = studentsList.filter(s => s.trust_branch === branchName).length;
    const inchargesInBranch = incharges.filter(i => i.branch?.split(',').map((b: string) => b.trim()).includes(branchName)).length;
    return { studentsInBranch, inchargesInBranch };
  };

  const fixLegacyUrls = async () => {
    setIsFixing(true);
    try {
      const { data: apps, error: fetchError } = await supabase
        .from('applications')
        .select('id, file_url')
        .is('file_url', null);

      if (fetchError) throw fetchError;
      alert(`Found ${apps?.length || 0} applications to fix.`);
    } catch (error: any) {
      console.error('Fix URLs error:', error);
      alert('Error fixing URLs: ' + error.message);
    } finally {
      setIsFixing(false);
    }
  };

  const handleUpdateStatus = async (id: string, status: 'approved' | 'rejected') => {
    setIsUpdating(id);
    try {
      const updateData: any = { status };
      if (status === 'approved') {
        updateData.chairman_comment = approvalComment;
      }

      const { error } = await supabase
        .from('applications')
        .update(updateData)
        .eq('id', id);

      if (error) throw error;

      setApplications(prev => prev.map(app => app.id === id ? { ...app, status, chairman_comment: approvalComment } : app));
      alert(`Application ${status}!`);
      setShowApprovalModal(false);
      setApprovalComment('');
    } catch (error: any) {
      console.error('Update status error:', error);
      alert('Error updating status: ' + error.message);
    } finally {
      setIsUpdating(null);
    }
  };

  const handleUpdateStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStudent) return;

    const is10thClass = (editingStudent.class_standard || '').toLowerCase().trim() === '10th' || (editingStudent.course_type || '').toLowerCase().trim() === '10th';

    if (!is10thClass) {
      if (!editingStudent.mobile_number || !editingStudent.mobile_number.trim()) {
        alert('Student Mobile Number is mandatory for classes/courses other than 10th Class.');
        return;
      }
      if (!editingStudent.email || !editingStudent.email.trim()) {
        alert('Student Email Address is mandatory for classes/courses other than 10th Class.');
        return;
      }
    }

    setIsUpdating(editingStudent.id);
    try {
      const { error } = await supabase
        .from('students')
        .update({
          full_name: editingStudent.full_name,
          father_name: editingStudent.father_name,
          mother_name: editingStudent.mother_name,
          father_mobile: editingStudent.father_mobile,
          mother_mobile: editingStudent.mother_mobile,
          dob: editingStudent.dob,
          gender: editingStudent.gender,
          cast: editingStudent.cast || null,
          email: editingStudent.email?.trim() || null,
          mobile_number: editingStudent.mobile_number?.trim() || null,
          address: editingStudent.address,
          trust_branch: editingStudent.trust_branch,
          ssc_school: editingStudent.ssc_school,
          ssc_board: editingStudent.ssc_board,
          ssc_year: editingStudent.ssc_year,
          ssc_percentage: editingStudent.ssc_percentage,
          course_type: editingStudent.course_type,
          class_standard: editingStudent.class_standard,
          college_name: editingStudent.college_name,
          branch: editingStudent.branch,
          year_of_joining: editingStudent.year_of_joining,
          pin_number: editingStudent.pin_number,
          diploma_percentage: editingStudent.diploma_percentage,
          btech_college: editingStudent.btech_college,
          btech_year: editingStudent.btech_year,
          btech_branch: editingStudent.btech_branch,
          btech_pin: editingStudent.btech_pin,
          university_name: editingStudent.university_name,
          status: editingStudent.status
        })
        .eq('id', editingStudent.id);

      if (error) throw error;

      setStudentsList(prev => prev.map(s => s.id === editingStudent.id ? editingStudent : s));
      setSelectedStudent(editingStudent);
      setEditingStudent(null);
      alert('Student updated successfully!');
    } catch (error: any) {
      console.error('Update student error:', error);
      alert('Error updating student: ' + error.message);
    } finally {
      setIsUpdating(null);
    }
  };

  const handleDeleteStudent = async (id: string) => {
    try {
      const { error } = await supabase
        .from('students')
        .delete()
        .eq('id', id);

      if (error) throw error;

      setStudentsList(prev => prev.filter(s => s.id !== id));
      alert('Student deleted successfully!');
    } catch (error: any) {
      console.error('Delete student error:', error);
      alert('Error deleting student: ' + error.message);
    }
  };

  const filteredStudents = studentsList.filter(s => {
    const searchLower = searchTerm.toLowerCase();
    const matchesSearch = 
      (s.full_name || '').toLowerCase().includes(searchLower) || 
      (s.email || '').toLowerCase().includes(searchLower) ||
      (s.trust_id || '').toLowerCase().includes(searchLower) ||
      (s.father_name || '').toLowerCase().includes(searchLower) ||
      (s.mobile_number || '').toLowerCase().includes(searchLower) ||
      (s.college_name || '').toLowerCase().includes(searchLower) ||
      (s.branch || '').toLowerCase().includes(searchLower);
    
    const matchesFilter = filter === 'All' || 
      (filter === 'Logged In' && (s.status === 'Active' || !s.status)) || 
      (filter === 'Not Logged In' && s.status === 'Pending') ||
      (filter === 'Suspended' && s.status === 'Suspended');
    const matchesBranch = branchFilter === 'All' || s.trust_branch === branchFilter;
    
    let matchesClass = true;
    if (classFilter !== 'All') {
      const standard = (s.class_standard || '').toLowerCase();
      const course = (s.course_type || '').toLowerCase();
      const univ = (s.university_name || '').toLowerCase();

      if (classFilter === '10th') {
        matchesClass = standard === '10th';
      } else if (classFilter === 'Intermediate') {
        matchesClass = standard === 'intermediater' || course === 'intermediate' || univ === 'intermediate';
      } else if (classFilter === 'Diploma') {
        matchesClass = ['diploma', 'diploma 1st year'].includes(standard) || course === 'diploma' || univ === 'diploma';
      } else if (classFilter === 'B.Tech') {
        matchesClass = standard === 'b-tech' || course === 'btech';
      } else if (classFilter === 'Degree') {
        matchesClass = standard === 'degree' || course === 'degree';
      }
    }

    let matchesYear = true;
    if (yearFilter !== 'All') {
      let studentYear = '';
      if (s.btech_year) {
        const y = s.btech_year.toLowerCase();
        if (y.includes('1') || y.includes('1st') || y === 'first') studentYear = '1st';
        else if (y.includes('2') || y.includes('2nd') || y === 'second') studentYear = '2nd';
        else if (y.includes('3') || y.includes('3rd') || y === 'third') studentYear = '3rd';
        else if (y.includes('4') || y.includes('4th') || y === 'fourth') studentYear = '4th';
      } else if (s.class_standard) {
        const cs = s.class_standard.toLowerCase();
        if (cs.includes('1st') || cs.includes('1')) studentYear = '1st';
        else if (cs.includes('2nd') || cs.includes('2')) studentYear = '2nd';
        else if (cs.includes('3rd') || cs.includes('3')) studentYear = '3rd';
        else if (cs.includes('4th') || cs.includes('4')) studentYear = '4th';
      }
      matchesYear = studentYear === yearFilter;
    }

    return matchesSearch && matchesFilter && matchesBranch && matchesClass && matchesYear;
  });

  const filteredApps = applications.filter(app => {
    const matchesSearch = (app.full_name || '').toLowerCase().includes(searchTerm.toLowerCase()) || 
                          (app.student_id || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
                          (app.email || '').toLowerCase().includes(searchTerm.toLowerCase());
    const matchesBranch = branchFilter === 'All' || app.trust_branch === branchFilter;
    const matchesStatus = appFilter === 'All' || app.status === appFilter;
    return matchesSearch && matchesBranch && matchesStatus;
  });

  const filteredAttendance = attendanceLogs.filter(log => {
    const student = log.students as any;
    const matchesSearch = 
      (student?.full_name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (student?.trust_id || '').toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesBranch = branchFilter === 'All' || student?.trust_branch === branchFilter;
    
    return matchesSearch && matchesBranch;
  });

  const filteredIncharges = incharges.filter(i => {
    const matchesSearch = 
      (i.full_name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (i.email || '').toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesBranch = branchFilter === 'All' || i.branch === branchFilter;
    
    return matchesSearch && matchesBranch;
  });

  const filteredNotices = notices.filter(notice => {
    const matchesSearch = 
      (notice.title || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (notice.content || '').toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesBranch = branchFilter === 'All' || notice.branches.includes(branchFilter) || notice.branches.includes('All');
    
    return matchesSearch && matchesBranch;
  });

  const filteredActiveCount = filteredStudents.filter(s => s.status === 'Active' || !s.status).length;
  const filteredPendingCount = filteredStudents.filter(s => s.status === 'Pending').length;
  const filteredSuspendedCount = filteredStudents.filter(s => s.status === 'Suspended').length;

  const filteredApprovedApps = filteredApps.filter(a => a.status === 'approved').length;
  const filteredPendingApps = filteredApps.filter(a => a.status.startsWith('pending')).length;
  const filteredRejectedApps = filteredApps.filter(a => a.status === 'rejected').length;

  const getFormattedStudentsForExport = (list: Student[]) => {
    return list.map((s, index) => ({
      'S.No': index + 1,
      'Student ID (Trust ID)': s.trust_id || 'N/A',
      'Full Name': s.full_name || 'N/A',
      'Status': s.status || 'Active',
      'Trust Branch': s.trust_branch || 'N/A',
      'Gender': s.gender || 'N/A',
      'Caste / Category': s.cast || 'N/A',
      'Date of Birth': s.dob || 'N/A',
      'Email Address': s.email || 'N/A',
      'Mobile Number': s.mobile_number || 'N/A',
      "Father's Name": s.father_name || 'N/A',
      "Father's Mobile": s.father_mobile || 'N/A',
      "Mother's Name": s.mother_name || 'N/A',
      "Mother's Mobile": s.mother_mobile || 'N/A',
      'Address': s.address || 'N/A',
      'Course Type': s.course_type || 'N/A',
      'Class / Standard': s.class_standard || 'N/A',
      'College / Institution': s.college_name || 'N/A',
      'Branch / Stream': s.branch || 'N/A',
      'Year of Joining': s.year_of_joining || 'N/A',
      'PIN / Roll Number': s.pin_number || 'N/A',
      '10th School': s.ssc_school || 'N/A',
      '10th Board': s.ssc_board || 'N/A',
      '10th Pass Year': s.ssc_year || 'N/A',
      '10th Percentage / GPA': s.ssc_percentage ? `${s.ssc_percentage}%` : 'N/A',
      'Diploma Percentage': s.diploma_percentage ? `${s.diploma_percentage}%` : 'N/A',
      'B.Tech College': s.btech_college || 'N/A',
      'B.Tech Branch': s.btech_branch || 'N/A',
      'B.Tech Year': s.btech_year || 'N/A',
      'B.Tech PIN': s.btech_pin || 'N/A',
      'University': s.university_name || 'N/A',
      'Registered Date': s.created_at ? new Date(s.created_at).toLocaleString() : 'N/A'
    }));
  };

  const getFormattedApplicationsForExport = (list: FeeApplication[]) => {
    return list.map((app, index) => ({
      'S.No': index + 1,
      'Application ID': app.id,
      'Student ID': app.student_id || 'N/A',
      'Applicant Full Name': app.full_name || 'N/A',
      'Trust Branch': app.trust_branch || 'N/A',
      'Application Status': app.status || 'N/A',
      'College Name': app.college_name || 'N/A',
      'PIN Number': app.pin_number || app.pin_no || 'N/A',
      'Phone Number': app.phone_number || app.phone_no || 'N/A',
      'Email': app.email || 'N/A',
      'Requesting For': app.requesting_for || 'N/A',
      'Contribution Amount': app.contribution || 'N/A',
      'Live Trust Attendance (%)': app.live_trust_attendance != null ? `${app.live_trust_attendance}%` : 'N/A',
      'Submitted Trust Attendance (%)': app.trust_attendance ? `${app.trust_attendance}%` : 'N/A',
      'College Attendance (%)': app.college_attendance ? `${app.college_attendance}%` : 'N/A',
      'Academic Year': app.academic_year || 'N/A',
      'CEEP Rank': app.ceep_rank || 'N/A',
      'ECET Rank': app.ecet_rank || 'N/A',
      'Branch Incharge Remarks': app.branch_incharge_comment || 'N/A',
      'Super Incharge Remarks': app.super_incharge_comment || 'N/A',
      'Chairman Remarks': app.chairman_comment || 'N/A',
      'Application Date': app.date || (app.created_at ? new Date(app.created_at).toLocaleDateString() : 'N/A'),
      'Document URL': app.file_url || 'N/A',
      'Submission Timestamp': app.created_at ? new Date(app.created_at).toLocaleString() : 'N/A'
    }));
  };

  const getFormattedAttendanceForExport = (list: any[]) => {
    return list.map((log, index) => {
      const student = log.students as any;
      return {
        'S.No': index + 1,
        'Student Name': student?.full_name || 'N/A',
        'Trust ID / SID': student?.trust_id || 'N/A',
        'Branch': student?.trust_branch || log.branch || 'N/A',
        'College Name': student?.college_name || 'N/A',
        'Date': log.date || (log.created_at ? new Date(log.created_at).toLocaleDateString() : 'N/A'),
        'Check-in Time': log.time || (log.created_at ? new Date(log.created_at).toLocaleTimeString() : 'N/A'),
        'Status': log.status || 'Present',
        'Verification Method': log.verification_method || 'Face Recognition',
        'Location Verification': log.location_status || 'Campus Verified',
        'Timestamp': log.created_at ? new Date(log.created_at).toLocaleString() : 'N/A'
      };
    });
  };

  const getFormattedInchargesForExport = (list: any[]) => {
    return list.map((i, index) => ({
      'S.No': index + 1,
      'Full Name': i.full_name || 'N/A',
      'Email Address': i.email || 'N/A',
      'Role / Designation': i.role || 'branch_incharge',
      'Assigned Branches': i.branch || 'N/A',
      'Phone Number': i.mobile_number || i.phone || 'N/A',
      'Registered Date': i.created_at ? new Date(i.created_at).toLocaleString() : 'N/A'
    }));
  };

  const getFormattedBranchesForExport = (list: any[]) => {
    return list.map((b, index) => {
      const stats = getBranchStats(b.name);
      return {
        'S.No': index + 1,
        'Branch Name': b.name || 'N/A',
        'Students Enrolled': stats.studentsInBranch,
        'Incharges Assigned': stats.inchargesInBranch,
        'Latitude': b.latitude ?? 'N/A',
        'Longitude': b.longitude ?? 'N/A',
        'Radius (Meters)': b.radius ?? 100,
        'Created Date': b.created_at ? new Date(b.created_at).toLocaleString() : 'N/A'
      };
    });
  };

  const getFormattedNoticesForExport = (list: any[]) => {
    return list.map((n, index) => ({
      'S.No': index + 1,
      'Notice Title': n.title || 'N/A',
      'Notice Content': n.content || 'N/A',
      'Target Branches': Array.isArray(n.branches) ? n.branches.join(', ') : (n.branches || 'All'),
      'Posted By': n.created_by || 'N/A',
      'Posted Date': n.created_at ? new Date(n.created_at).toLocaleString() : 'N/A'
    }));
  };

  const getCurrentTabName = () => {
    switch (activeTab) {
      case 'students': return 'Students';
      case 'applications': return 'Fee Applications';
      case 'attendance': return "Today's Attendance";
      case 'incharges': return 'Incharges';
      case 'branches': return 'Branches';
      case 'notices': return 'Notices';
      default: return 'Data';
    }
  };

  const getCurrentFilteredCount = () => {
    switch (activeTab) {
      case 'students': return filteredStudents.length;
      case 'applications': return filteredApps.length;
      case 'attendance': return filteredAttendance.length;
      case 'incharges': return filteredIncharges.length;
      case 'branches': return filteredBranches.length;
      case 'notices': return filteredNotices.length;
      default: return 0;
    }
  };

  const handleExportActiveTabToExcel = () => {
    const dateStr = new Date().toISOString().split('T')[0];
    const filterSuffix = branchFilter !== 'All' ? `_${branchFilter}` : '';

    if (activeTab === 'students') {
      const formatted = getFormattedStudentsForExport(filteredStudents);
      exportJsonToExcel(formatted, `PSS_Students_Complete_Data${filterSuffix}_${dateStr}`, 'Students');
    } else if (activeTab === 'applications') {
      const formatted = getFormattedApplicationsForExport(filteredApps);
      exportJsonToExcel(formatted, `PSS_Fee_Applications${filterSuffix}_${dateStr}`, 'Applications');
    } else if (activeTab === 'attendance') {
      const formatted = getFormattedAttendanceForExport(filteredAttendance);
      exportJsonToExcel(formatted, `PSS_Attendance${filterSuffix}_${dateStr}`, 'Attendance');
    } else if (activeTab === 'incharges') {
      const formatted = getFormattedInchargesForExport(filteredIncharges);
      exportJsonToExcel(formatted, `PSS_Incharges${filterSuffix}_${dateStr}`, 'Incharges');
    } else if (activeTab === 'branches') {
      const formatted = getFormattedBranchesForExport(filteredBranches);
      exportJsonToExcel(formatted, `PSS_Branches_${dateStr}`, 'Branches');
    } else if (activeTab === 'notices') {
      const formatted = getFormattedNoticesForExport(filteredNotices);
      exportJsonToExcel(formatted, `PSS_Notices${filterSuffix}_${dateStr}`, 'Notices');
    }
  };

  const handleExportAllTabsToExcel = () => {
    const dateStr = new Date().toISOString().split('T')[0];
    const sheets = [
      { name: 'Students', data: getFormattedStudentsForExport(filteredStudents) },
      { name: 'Fee Applications', data: getFormattedApplicationsForExport(filteredApps) },
      { name: 'Attendance', data: getFormattedAttendanceForExport(filteredAttendance) },
      { name: 'Incharges', data: getFormattedInchargesForExport(filteredIncharges) },
      { name: 'Branches', data: getFormattedBranchesForExport(filteredBranches) },
      { name: 'Notices', data: getFormattedNoticesForExport(filteredNotices) },
    ];
    exportMultiSheetExcel(sheets, `PSS_Complete_Dashboard_Export_${dateStr}`);
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      {/* Dashboard Header */}
      <header className="bg-white border-b border-slate-200 px-4 lg:px-8 py-4 flex justify-between items-center sticky top-0 z-40">
        <Link to="/" className="flex items-center gap-4 group hover:opacity-90 transition-opacity">
          <img src={PSS_LOGO} alt="PSS Logo" className="w-10 h-10 rounded-full" referrerPolicy="no-referrer" />
          <div>
            <h1 className="text-lg font-bold text-slate-800 leading-tight group-hover:text-blue-600 transition-colors">PSS Admin Dashboard</h1>
            <p className="text-xs font-medium text-slate-500">Chairman: Dr (H.C) P Srinivas</p>
          </div>
        </Link>
        <div className="flex items-center gap-3">
          <Link 
            to="/"
            className="flex items-center gap-2 px-3.5 py-2 border border-slate-200 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-50 font-bold text-sm transition-all shadow-sm"
            title="Back to Home"
          >
            <Home className="w-4 h-4 text-slate-500" />
            <span className="hidden sm:inline">Back to Home</span>
          </Link>
          <button 
            onClick={onChangePassword}
            className="flex items-center gap-2 px-3 py-2 text-slate-500 hover:text-slate-900 hover:bg-slate-50 transition-colors rounded-xl border border-slate-200 font-bold text-sm shadow-sm"
            title="Settings & Security"
            aria-label="Settings"
          >
            <Settings className="w-4 h-4 text-slate-500" />
            <span className="hidden sm:inline">Settings</span>
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-4 lg:p-8 space-y-8">
        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-50 rounded-full flex items-center justify-center text-blue-600">
              <span className="text-lg font-bold">{studentsList.length}</span>
            </div>
            <div>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider leading-tight">Total Students</p>
              <p className="text-sm font-bold text-slate-900 leading-tight">Registered</p>
            </div>
          </div>

          <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 flex items-center gap-3">
            <div className="w-10 h-10 bg-purple-50 rounded-full flex items-center justify-center text-purple-600">
              <School className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider leading-tight">Total Branches</p>
              <p className="text-sm font-bold text-slate-900 leading-tight">{branchesList.length} Units</p>
            </div>
          </div>

          <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 flex items-center gap-3">
            <div className="w-10 h-10 bg-orange-50 rounded-full flex items-center justify-center text-orange-600">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider leading-tight">Pending</p>
              <p className="text-sm font-bold text-slate-900 leading-tight">{applications.filter(a => a.status === 'pending_chairman').length} Apps</p>
            </div>
          </div>

          <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 flex items-center gap-3">
            <div className="w-10 h-10 bg-emerald-50 rounded-full flex items-center justify-center text-emerald-600">
              <CheckCircle className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider leading-tight">Accepted</p>
              <p className="text-sm font-bold text-slate-900 leading-tight">{applications.filter(a => a.status === 'approved').length} Apps</p>
            </div>
          </div>

          <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 flex items-center gap-3">
            <div className="w-10 h-10 bg-red-50 rounded-full flex items-center justify-center text-red-600">
              <CloseIcon className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider leading-tight">Rejected</p>
              <p className="text-sm font-bold text-slate-900 leading-tight">{applications.filter(a => a.status === 'rejected').length} Apps</p>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div style={{ backgroundColor: '#e7f8fc' }} className="flex border-b border-slate-200 overflow-x-auto scrollbar-hide">
          <button 
            onClick={() => { setActiveTab('students'); setBranchFilter('All'); setFilter('All'); }}
            className={`px-8 py-4 text-sm font-bold transition-all whitespace-nowrap ${activeTab === 'students' ? 'text-slate-900 border-b-2 border-slate-900' : 'text-slate-400 hover:text-slate-600'}`}
          >
            Students ({studentsList.length})
          </button>
          <button 
            onClick={() => { setActiveTab('applications'); setBranchFilter('All'); setFilter('All'); }}
            className={`px-8 py-4 text-sm font-bold transition-all whitespace-nowrap ${activeTab === 'applications' ? 'text-slate-900 border-b-2 border-slate-900' : 'text-slate-400 hover:text-slate-600'}`}
          >
            Fee Applications ({applications.length})
          </button>
          <button 
            onClick={() => { setActiveTab('attendance'); setBranchFilter('All'); setFilter('All'); }}
            className={`px-8 py-4 text-sm font-bold transition-all whitespace-nowrap ${activeTab === 'attendance' ? 'text-slate-900 border-b-2 border-slate-900' : 'text-slate-400 hover:text-slate-600'}`}
          >
            Today's Attendance ({attendanceLogs.length})
          </button>
          <button 
            onClick={() => { setActiveTab('incharges'); setBranchFilter('All'); setFilter('All'); }}
            className={`px-8 py-4 text-sm font-bold transition-all whitespace-nowrap ${activeTab === 'incharges' ? 'text-slate-900 border-b-2 border-slate-900' : 'text-slate-400 hover:text-slate-600'}`}
          >
            Manage Incharges ({incharges.length})
          </button>
          <button 
            onClick={() => { setActiveTab('notices'); setBranchFilter('All'); setFilter('All'); }}
            className={`px-8 py-4 text-sm font-bold transition-all whitespace-nowrap ${activeTab === 'notices' ? 'text-slate-900 border-b-2 border-slate-900' : 'text-slate-400 hover:text-slate-600'}`}
          >
            Notices ({notices.length})
          </button>
          <button 
            onClick={() => { setActiveTab('branches'); setBranchFilter('All'); setFilter('All'); }}
            className={`px-8 py-4 text-sm font-bold transition-all whitespace-nowrap ${activeTab === 'branches' ? 'text-slate-900 border-b-2 border-slate-900' : 'text-slate-400 hover:text-slate-600'}`}
          >
            Branches ({branchesList.length})
          </button>
          <button 
            onClick={() => { setActiveTab('signup-code'); }}
            className={`px-8 py-4 text-sm font-bold transition-all whitespace-nowrap ${activeTab === 'signup-code' ? 'text-slate-900 border-b-2 border-slate-900' : 'text-slate-400 hover:text-slate-600'}`}
          >
            Signup Code
          </button>
        </div>

        {/* Table Controls */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
          <div className="p-4 flex flex-col md:flex-row gap-4 items-stretch md:items-center">
            <div className="relative flex-1 w-full">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <input 
                type="text" 
                placeholder={`Search...`}
                className="w-full pl-12 pr-4 py-3 rounded-xl border border-slate-100 focus:border-slate-300 outline-none transition-all text-sm"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
              <div className="flex items-center gap-1.5 text-slate-500 text-xs font-bold shrink-0">
                <Filter className="w-4 h-4 text-slate-400" />
                <span className="md:hidden text-slate-600">Filters:</span>
              </div>

              {activeTab === 'students' && (
                <>
                  <select 
                    className="flex-1 sm:flex-none min-w-[120px] px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-slate-400 outline-none transition-all text-xs sm:text-sm font-medium bg-slate-50 text-slate-700 shadow-sm"
                    value={filter}
                    onChange={(e) => setFilter(e.target.value)}
                    aria-label="Filter by Status"
                  >
                    <option value="Logged In">Active</option>
                    <option value="Not Logged In">Pending</option>
                    <option value="Suspended">Suspended</option>
                    <option value="All">All Status</option>
                  </select>

                  <select 
                    className="flex-1 sm:flex-none min-w-[130px] px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-slate-400 outline-none transition-all text-xs sm:text-sm font-medium bg-slate-50 text-slate-700 shadow-sm"
                    value={classFilter}
                    onChange={(e) => setClassFilter(e.target.value)}
                    aria-label="Filter by Class"
                  >
                    <option value="All">All Classes/Courses</option>
                    <option value="10th">School (10th)</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="Diploma">Diploma</option>
                    <option value="B.Tech">B.Tech</option>
                    <option value="Degree">Degree</option>
                  </select>

                  <select 
                    className="flex-1 sm:flex-none min-w-[110px] px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-slate-400 outline-none transition-all text-xs sm:text-sm font-medium bg-slate-50 text-slate-700 shadow-sm"
                    value={yearFilter}
                    onChange={(e) => setYearFilter(e.target.value)}
                    aria-label="Filter by Year"
                  >
                    <option value="All">All Years</option>
                    <option value="1st">1st Year</option>
                    <option value="2nd">2nd Year</option>
                    <option value="3rd">3rd Year</option>
                    <option value="4th">4th Year</option>
                  </select>
                </>
              )}

              {(activeTab === 'students' || activeTab === 'attendance' || activeTab === 'incharges' || activeTab === 'applications' || activeTab === 'notices') && (
                <select 
                  className="flex-1 sm:flex-none min-w-[130px] px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-slate-400 outline-none transition-all text-xs sm:text-sm font-medium bg-slate-50 text-slate-700 shadow-sm"
                  value={branchFilter}
                  onChange={(e) => setBranchFilter(e.target.value)}
                  aria-label="Filter by Branch"
                >
                  <option value="All">All Branches</option>
                  {branchesList.map(b => (
                    <option key={b.id} value={b.name}>{b.name}</option>
                  ))}
                </select>
              )}

              {activeTab === 'applications' && (
                <select 
                  className="flex-1 sm:flex-none min-w-[130px] px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-slate-400 outline-none transition-all text-xs sm:text-sm font-medium bg-slate-50 text-slate-700 shadow-sm"
                  value={appFilter}
                  onChange={(e) => setAppFilter(e.target.value)}
                  aria-label="Filter by Status"
                >
                  <option value="All">All Status</option>
                  <option value="pending_branch">Pending Branch</option>
                  <option value="pending_super">Pending Super</option>
                  <option value="pending_chairman">Pending Chairman</option>
                  <option value="approved">Approved</option>
                  <option value="rejected">Rejected</option>
                </select>
              )}
            </div>

            {activeTab === 'incharges' && (
              <button 
                onClick={() => setShowAddIncharge(true)}
                className="w-full sm:w-auto px-6 py-3 bg-slate-900 text-white font-bold rounded-xl hover:bg-slate-800 transition-all shadow-lg flex items-center justify-center gap-2 whitespace-nowrap text-sm"
              >
                <Users className="w-4 h-4" />
                <span>Add New Incharge</span>
              </button>
            )}

            {activeTab === 'notices' && (
              <button 
                onClick={() => setShowAddNotice(true)}
                className="w-full sm:w-auto px-6 py-3 bg-slate-900 text-white font-bold rounded-xl hover:bg-slate-800 transition-all shadow-lg flex items-center justify-center gap-2 whitespace-nowrap text-sm"
              >
                <MessageSquare className="w-4 h-4" />
                <span>Add New Notice</span>
              </button>
            )}

            {activeTab === 'branches' && (
              <button 
                onClick={() => setIsAddingBranch(true)}
                className="w-full sm:w-auto px-6 py-3 bg-slate-900 text-white font-bold rounded-xl hover:bg-slate-800 transition-all shadow-lg flex items-center justify-center gap-2 whitespace-nowrap text-sm"
              >
                <School className="w-4 h-4" />
                <span>Add New Branch</span>
              </button>
            )}
          </div>

          {/* Total Results Bar */}
          <div className="bg-slate-50 border-t border-slate-100 px-4 py-2.5 flex flex-wrap gap-2 items-center justify-between text-xs text-slate-600">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-medium flex items-center gap-2">
                <span>Total Results:</span>
                <span className="font-bold text-slate-900 bg-white px-2.5 py-0.5 rounded-md border border-slate-200 shadow-xs">
                  {activeTab === 'students' && filteredStudents.length}
                  {activeTab === 'applications' && filteredApps.length}
                  {activeTab === 'attendance' && filteredAttendance.length}
                  {activeTab === 'incharges' && filteredIncharges.length}
                  {activeTab === 'notices' && filteredNotices.length}
                  {activeTab === 'branches' && branchesList.length}
                  {activeTab === 'signup-code' && 1}
                </span>
              </span>

              {/* Active Filter Badges */}
              {(branchFilter !== 'All' || filter !== 'All' || classFilter !== 'All' || yearFilter !== 'All' || searchTerm.trim()) && (
                <div className="hidden sm:flex items-center gap-1.5 text-[11px] text-slate-500 border-l border-slate-200 pl-2">
                  <span>Filtered by:</span>
                  {branchFilter !== 'All' && (
                    <span className="bg-emerald-50 text-emerald-700 font-semibold px-2 py-0.5 rounded border border-emerald-200">
                      Branch: {branchFilter}
                    </span>
                  )}
                  {activeTab === 'students' && filter !== 'All' && (
                    <span className="bg-blue-50 text-blue-700 font-semibold px-2 py-0.5 rounded border border-blue-200">
                      Status: {filter}
                    </span>
                  )}
                  {activeTab === 'students' && classFilter !== 'All' && (
                    <span className="bg-indigo-50 text-indigo-700 font-semibold px-2 py-0.5 rounded border border-indigo-200">
                      Class: {classFilter}
                    </span>
                  )}
                  {activeTab === 'students' && yearFilter !== 'All' && (
                    <span className="bg-amber-50 text-amber-700 font-semibold px-2 py-0.5 rounded border border-amber-200">
                      Year: {yearFilter}
                    </span>
                  )}
                  {searchTerm.trim() && (
                    <span className="bg-slate-200 text-slate-800 font-semibold px-2 py-0.5 rounded border border-slate-300 max-w-[120px] truncate">
                      "{searchTerm}"
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* Export Actions inside Total Results Bar */}
            {activeTab !== 'signup-code' && (
              <div className="flex items-center gap-2">
                <button
                  onClick={handleExportActiveTabToExcel}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white font-bold rounded-lg shadow-sm hover:shadow transition-all text-xs cursor-pointer group"
                  title={`Export ${getCurrentTabName()} (${getCurrentFilteredCount()} rows) with complete data to Excel (.xlsx)`}
                >
                  <svg className="w-3.5 h-3.5 fill-current text-white shrink-0" viewBox="0 0 24 24">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6zM6 20V4h7v5h5v11H6z"/>
                    <path d="M8.5 13.5l1.8 2.5-1.8 2.5h1.5l1-1.6 1 1.6h1.5l-1.8-2.5 1.8-2.5h-1.5l-1 1.6-1-1.6H8.5z"/>
                  </svg>
                  <span>Export to Excel</span>
                  <span className="bg-emerald-700/90 text-[10px] px-1.5 py-0.2 rounded font-semibold text-emerald-100">
                    {getCurrentFilteredCount()}
                  </span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* List Content */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
          {activeTab === 'students' ? (
            <div className="overflow-x-auto">
              {/* ... existing students table ... */}
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-100">
                    <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">SID</th>
                    <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Student Details</th>
                    <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider font-sans">Trust Branch</th>
                    <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider font-sans">Class/Course</th>
                    <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider font-sans max-w-[180px]">College / School Name</th>
                    <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {filteredStudents.map((student) => (
                    <tr key={student.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="px-6 py-6">
                        <span className="px-3 py-1 bg-slate-100 rounded-full text-xs font-bold text-slate-600">
                          {student.trust_id}
                        </span>
                      </td>
                      <td className="px-6 py-6">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full overflow-hidden bg-slate-100 border border-slate-200 flex-shrink-0">
                            {student.photo_url ? (
                              <img 
                                src={student.photo_url} 
                                alt={student.full_name} 
                                className="w-full h-full object-cover"
                                referrerPolicy="no-referrer"
                                onError={(e) => {
                                  (e.target as HTMLImageElement).src = `https://ui-avatars.com/api/?name=${encodeURIComponent(student.full_name)}&background=random`;
                                }}
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-slate-400">
                                <Users className="w-5 h-5" />
                              </div>
                            )}
                          </div>
                          <div>
                            <p className="text-sm font-bold text-slate-900">{student.full_name}</p>
                            <p className="text-xs text-slate-500">{student.mobile_number}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-6">
                        <span className="text-sm font-medium text-slate-700">{student.trust_branch}</span>
                      </td>
                      <td className="px-6 py-6">
                        <span className="text-sm font-semibold text-slate-700 uppercase whitespace-nowrap">
                          {(() => {
                            const cs = student.class_standard || student.course_type || 'N/A';
                            const lower = cs.toLowerCase();
                            
                            // Determine year digit
                            let yearDigit = '';
                            if (student.btech_year) {
                              const y = student.btech_year.toLowerCase();
                              if (y.includes('1')) yearDigit = '1';
                              else if (y.includes('2')) yearDigit = '2';
                              else if (y.includes('3')) yearDigit = '3';
                              else if (y.includes('4')) yearDigit = '4';
                            }
                            
                            // Re-format base course label
                            let label = cs;
                            if (lower === 'intermediater' || lower === 'intermediate') {
                              label = 'INTERMEDIATE';
                            } else if (lower === 'btech' || lower === 'b-tech') {
                              label = 'B-TECH';
                            } else if (lower === 'diploma 1st year') {
                              label = 'DIPLOMA';
                              if (!yearDigit) yearDigit = '1';
                            } else if (lower === 'diploma') {
                              label = 'DIPLOMA';
                            } else if (lower === 'degree') {
                              label = 'DEGREE';
                            } else if (lower === '10th') {
                              label = '10th Class';
                            }

                            if (yearDigit && ['intermediate', 'intermediater', 'diploma', 'degree', 'btech', 'b-tech'].some(x => lower.includes(x))) {
                              return `${label} - ${yearDigit}`;
                            }
                            return label;
                          })()}
                        </span>
                      </td>
                      <td className="px-6 py-6 max-w-[180px]">
                        <span 
                          className="text-sm font-semibold text-slate-900 uppercase block whitespace-normal break-words line-clamp-3"
                          title={student.btech_college || student.college_name || student.ssc_school || 'N/A'}
                        >
                          {student.btech_college || student.college_name || student.ssc_school || 'N/A'}
                        </span>
                      </td>
                      <td className="px-6 py-6 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button 
                            onClick={() => setSelectedStudent(student)}
                            className="p-2 text-slate-400 hover:text-blue-600 transition-colors"
                            title="View Details"
                          >
                            <Eye className="w-5 h-5" />
                          </button>
                          <button 
                            onClick={() => setEditingStudent(student)}
                            className="p-2 text-slate-400 hover:text-emerald-600 transition-colors"
                            title="Edit Student"
                          >
                            <Pencil className="w-5 h-5" />
                          </button>
                          <button 
                            onClick={() => setStudentToDelete(student.id)}
                            className="p-2 text-slate-400 hover:text-red-600 transition-colors"
                            title="Delete Student"
                          >
                            <Trash2 className="w-5 h-5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : activeTab === 'applications' ? (
            <div className="overflow-x-auto">
              {/* ... applications table ... */}
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-100">
                    <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Student</th>
                    <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">College</th>
                    <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Request For</th>
                    <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Amount</th>
                    <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Date</th>
                    <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Status</th>
                    <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {filteredApps.map((app) => (
                    <tr key={app.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="px-6 py-6">
                        <div>
                          <p className="font-bold text-slate-900">{app.full_name}</p>
                          <p className="text-xs text-slate-500">{app.student_id}</p>
                        </div>
                      </td>
                      <td className="px-6 py-6">
                        <p className="text-sm font-medium text-slate-700">{app.college_name}</p>
                      </td>
                      <td className="px-6 py-6">
                        <p className="text-sm font-medium text-slate-700">{app.requesting_for}</p>
                      </td>
                      <td className="px-6 py-6">
                        <span className="font-bold text-slate-900">N/A</span>
                      </td>
                      <td className="px-6 py-6 text-sm text-slate-500">
                        {new Date(app.created_at).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-6">
                        <span className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                          app.status === 'pending_chairman' ? 'bg-orange-50 text-orange-600' : 
                          app.status === 'approved' ? 'bg-emerald-50 text-emerald-600' : 
                          'bg-red-50 text-red-600'
                        }`}>
                          {app.status === 'pending_chairman' ? 'Pending Chairman' : app.status}
                        </span>
                      </td>
                      <td className="px-6 py-6 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button 
                            onClick={() => setSelectedApp(app)}
                            className="p-2 text-slate-400 hover:text-blue-600 transition-colors"
                            title="View Details"
                          >
                            <Eye className="w-5 h-5" />
                          </button>
                          {app.status === 'pending_chairman' && (
                            <>
                              <button 
                                onClick={() => {
                                  setSelectedApp(app);
                                  setShowApprovalModal(true);
                                }}
                                disabled={isUpdating === app.id}
                                className="p-2 text-slate-400 hover:text-emerald-600 transition-colors disabled:opacity-50"
                                title="Approve"
                              >
                                <Check className="w-5 h-5" />
                              </button>
                              <button 
                                onClick={() => handleUpdateStatus(app.id, 'rejected')}
                                disabled={isUpdating === app.id}
                                className="p-2 text-slate-400 hover:text-red-600 transition-colors disabled:opacity-50"
                                title="Reject"
                              >
                                <CloseIcon className="w-5 h-5" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : activeTab === 'attendance' ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-100">
                    <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Student</th>
                    <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">SID</th>
                    <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">College</th>
                    <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Time</th>
                    <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {filteredAttendance.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-6 py-12 text-center text-slate-400 italic">
                        No attendance marked for today yet.
                      </td>
                    </tr>
                  ) : (
                    filteredAttendance.map((log) => (
                      <tr key={log.id} className="hover:bg-slate-50/50 transition-colors">
                        <td className="px-6 py-6">
                          <p className="font-bold text-slate-900">{(log.students as any)?.full_name || 'Unknown'}</p>
                        </td>
                        <td className="px-6 py-6">
                          <span className="px-3 py-1 bg-slate-100 rounded-full text-xs font-bold text-slate-600">
                            {(log.students as any)?.trust_id || 'N/A'}
                          </span>
                        </td>
                        <td className="px-6 py-6">
                          <p className="text-sm text-slate-600">{(log.students as any)?.college_name || 'N/A'}</p>
                        </td>
                        <td className="px-6 py-6 text-sm text-slate-500">
                          {new Date(log.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </td>
                        <td className="px-6 py-6">
                          <span className="px-3 py-1 bg-emerald-50 text-emerald-600 rounded-full text-[10px] font-bold uppercase tracking-wider">
                            Present
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          ) : activeTab === 'incharges' ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-100">
                    <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Full Name</th>
                    <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Email</th>
                    <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Role</th>
                    <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Branch</th>
                    <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Created At</th>
                    <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {filteredIncharges.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-6 py-12 text-center text-slate-400 italic">
                        No incharges added yet.
                      </td>
                    </tr>
                  ) : (
                    filteredIncharges.map((incharge) => (
                      <tr key={incharge.id} className="hover:bg-slate-50/50 transition-colors">
                        <td className="px-6 py-6 font-bold text-slate-900">{incharge.full_name}</td>
                        <td className="px-6 py-6 text-slate-600">{incharge.email}</td>
                        <td className="px-6 py-6">
                          <span className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                            incharge.role === 'super_incharge' ? 'bg-purple-50 text-purple-600' : 'bg-blue-50 text-blue-600'
                          }`}>
                            {incharge.role === 'super_incharge' ? 'Super Incharge' : 'Branch Incharge'}
                          </span>
                        </td>
                        <td className="px-6 py-6">
                          <div className="flex flex-wrap gap-1">
                            {incharge.branch?.split(',').map((b: string) => (
                              <span key={b} className="px-2 py-0.5 bg-slate-100 rounded-full text-[10px] font-bold text-slate-600 whitespace-nowrap">
                                {b.trim()}
                              </span>
                            ))}
                          </div>
                        </td>
                        <td className="px-6 py-6 text-sm text-slate-500">
                          {new Date(incharge.created_at).toLocaleDateString()}
                        </td>
                        <td className="px-6 py-6 text-right">
                          <button 
                            onClick={() => handleDeleteIncharge(incharge.id, incharge.email)}
                            className="p-2 text-slate-400 hover:text-red-600 transition-colors"
                            title="Delete Incharge"
                          >
                            <Trash2 className="w-5 h-5" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          ) : activeTab === 'notices' ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-100">
                    <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider w-1/2">Notice & Content</th>
                    <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Target Branches</th>
                    <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Date</th>
                    <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {filteredNotices.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-6 py-12 text-center text-slate-400 italic">
                        {searchTerm || branchFilter !== 'All' ? 'No notices match your search/filter.' : 'No notices sent yet.'}
                      </td>
                    </tr>
                  ) : (
                    filteredNotices.map((notice) => (
                      <tr key={notice.id} className="hover:bg-slate-50/50 transition-colors align-top">
                        <td className="px-6 py-5">
                          <div className="space-y-2 max-w-2xl">
                            <div className="flex items-center gap-2">
                              <span className="p-1.5 bg-indigo-50 text-indigo-600 rounded-lg shrink-0">
                                <MessageSquare className="w-4 h-4" />
                              </span>
                              <h4 className="font-bold text-slate-900 text-base leading-snug">
                                {notice.title}
                              </h4>
                            </div>
                            <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-100 text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">
                              {notice.content}
                            </div>
                            {notice.created_by && (
                              <p className="text-[11px] text-slate-400 font-medium">
                                Posted by: <span className="text-slate-600 font-semibold">{notice.created_by}</span>
                              </p>
                            )}
                          </div>
                        </td>
                        <td className="px-6 py-5">
                          <div className="flex flex-wrap gap-1.5 max-w-xs">
                            {notice.branches.map((b) => (
                              <span key={b} className="px-2.5 py-1 bg-indigo-50 text-indigo-700 rounded-lg text-xs font-semibold border border-indigo-100/60 whitespace-nowrap">
                                {b}
                              </span>
                            ))}
                          </div>
                        </td>
                        <td className="px-6 py-5 text-sm text-slate-500 whitespace-nowrap">
                          <span className="font-medium text-slate-800 block">
                            {new Date(notice.created_at).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}
                          </span>
                          <span className="text-xs text-slate-400">
                            {new Date(notice.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </td>
                        <td className="px-6 py-5 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1.5">
                            <button 
                              onClick={() => setEditingNotice(notice)}
                              className="p-2 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl transition-all"
                              title="Edit Notice"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button 
                              onClick={() => handleDeleteNotice(notice.id)}
                              className="p-2 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-xl transition-all"
                              title="Delete Notice"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          ) : activeTab === 'branches' ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-100">
                    <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Branch Name</th>
                    <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Students</th>
                    <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Incharges</th>
                    <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Created At</th>
                    <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {isLoadingBranches ? (
                    <tr>
                      <td colSpan={5} className="px-6 py-12 text-center text-slate-400 italic">
                        <div className="flex flex-col items-center gap-2">
                          <Loader2 className="w-8 h-8 animate-spin" />
                          <span>Loading existing branches...</span>
                        </div>
                      </td>
                    </tr>
                  ) : filteredBranches.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-6 py-12 text-center text-slate-400 italic">
                        {searchTerm ? 'No branches match your search.' : 'No branches added yet.'}
                      </td>
                    </tr>
                  ) : (
                    filteredBranches.map((branch) => {
                      const stats = getBranchStats(branch.name);
                      return (
                        <tr key={branch.id} className="hover:bg-slate-50/50 transition-colors">
                          <td className="px-6 py-6 font-bold text-slate-900">{branch.name}</td>
                          <td className="px-6 py-6">
                            <span className="px-2 py-1 bg-blue-50 text-blue-600 rounded-lg text-xs font-bold font-mono">
                              {stats.studentsInBranch}
                            </span>
                          </td>
                          <td className="px-6 py-6">
                            <span className="px-2 py-1 bg-purple-50 text-purple-600 rounded-lg text-xs font-bold font-mono">
                              {stats.inchargesInBranch}
                            </span>
                          </td>
                          <td className="px-6 py-6 text-sm text-slate-500">
                            {new Date(branch.created_at).toLocaleDateString()}
                          </td>
                          <td className="px-6 py-6 text-right">
                            <div className="flex justify-end gap-2">
                              <button 
                                onClick={() => setEditingBranch(branch)}
                                className="p-2 text-slate-400 hover:text-blue-600 transition-colors"
                                title="Edit Branch Geofence"
                              >
                                <Settings className="w-5 h-5" />
                              </button>
                              <button 
                                onClick={() => handleDeleteBranch(branch.id, branch.name)}
                                className="p-2 text-slate-400 hover:text-red-600 transition-colors"
                                title="Delete Branch"
                              >
                                <Trash2 className="w-5 h-5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          ) : activeTab === 'signup-code' ? (
            <div className="p-12 flex flex-col items-center justify-center text-center space-y-8">
              <div className="w-20 h-20 bg-emerald-50 rounded-full flex items-center justify-center text-emerald-600">
                <Lock className="w-10 h-10" />
              </div>
              
              <div className="max-w-md space-y-4">
                <h2 className="text-2xl font-bold text-slate-900">Student Registration Code</h2>
                <p className="text-slate-500">
                  Generate a 6-digit code that students must use to register. 
                  Each code is valid for <span className="font-bold text-slate-900">1 hour</span> from the time of generation.
                </p>
              </div>

              {signupCode.code ? (
                <div className="bg-slate-50 p-8 rounded-3xl border border-slate-100 w-full max-w-sm space-y-4">
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Active Code</p>
                  <div className="text-5xl font-black text-slate-900 tracking-[0.2em] font-mono">
                    {signupCode.code}
                  </div>
                  <div className="flex items-center justify-center gap-2 text-orange-600 bg-orange-50 py-2 px-4 rounded-full text-xs font-bold">
                    <Clock className="w-4 h-4" />
                    <span>Expires at: {new Date(signupCode.expiresAt!).toLocaleTimeString()}</span>
                  </div>
                </div>
              ) : (
                <div className="bg-slate-50 p-8 rounded-3xl border border-slate-100 w-full max-w-sm">
                  <p className="text-slate-400 italic">No active code. Generate one to allow student signups.</p>
                </div>
              )}

              <button 
                onClick={handleGenerateCode}
                disabled={isGeneratingCode}
                className="px-10 py-4 bg-slate-900 text-white font-bold rounded-2xl hover:bg-slate-800 transition-all shadow-xl shadow-slate-200 flex items-center gap-3 disabled:opacity-60"
              >
                {isGeneratingCode ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <>
                    <Settings className="w-5 h-5" />
                    <span>{signupCode.code ? 'Generate New Code' : 'Generate Signup Code'}</span>
                  </>
                )}
              </button>
            </div>
          ) : null}
        </div>
      </main>

      {/* Add Incharge Modal */}
      <AnimatePresence>
        {showAddIncharge && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowAddIncharge(false)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl p-8"
            >
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-xl font-bold text-slate-900">Add New Incharge</h3>
                <button onClick={() => setShowAddIncharge(false)} className="text-slate-400 hover:text-slate-600">
                  <CloseIcon className="w-6 h-6" />
                </button>
              </div>
              
              <form onSubmit={handleAddIncharge} className="space-y-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-400 uppercase">Full Name</label>
                  <input 
                    type="text" 
                    required
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-slate-900 outline-none transition-all"
                    value={newIncharge.fullName}
                    onChange={(e) => setNewIncharge({...newIncharge, fullName: e.target.value})}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-400 uppercase">Email</label>
                  <input 
                    type="email" 
                    required
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-slate-900 outline-none transition-all"
                    value={newIncharge.email}
                    onChange={(e) => setNewIncharge({...newIncharge, email: e.target.value})}
                  />
                </div>
                <div className="grid grid-cols-1 gap-6">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-400 uppercase">Role</label>
                    <select 
                      required
                      className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-slate-900 outline-none transition-all"
                      value={newIncharge.role}
                      onChange={(e) => {
                        const role = e.target.value;
                        let branches: string[] = [];
                        if (role === 'chairman') {
                          branches = branchesList.map(b => b.name);
                        }
                        setNewIncharge({...newIncharge, role, branches});
                      }}
                    >
                      <option value="branch_incharge">Branch Incharge</option>
                      <option value="super_incharge">Super Incharge</option>
                      <option value="chairman">Chairman</option>
                    </select>
                  </div>

                  {newIncharge.role === 'branch_incharge' ? (
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-400 uppercase">Branch</label>
                      <select 
                        required
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-slate-900 outline-none transition-all"
                        value={newIncharge.branches[0] || ''}
                        onChange={(e) => setNewIncharge({...newIncharge, branches: [e.target.value]})}
                      >
                        <option value="">Select Branch</option>
                        {branchesList.map(b => (
                          <option key={b.id} value={b.name}>{b.name}</option>
                        ))}
                      </select>
                    </div>
                  ) : newIncharge.role === 'super_incharge' ? (
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-400 uppercase block mb-2">Select Accessible Branches</label>
                      <div className="grid grid-cols-2 gap-3">
                        {branchesList.map(b => (
                          <label key={b.id} className="flex items-center gap-2 p-3 rounded-xl border border-slate-100 hover:bg-slate-50 cursor-pointer transition-all">
                            <input 
                              type="checkbox"
                              checked={newIncharge.branches.includes(b.name)}
                              onChange={(e) => {
                                const branches = e.target.checked 
                                  ? [...newIncharge.branches, b.name]
                                  : newIncharge.branches.filter(item => item !== b.name);
                                setNewIncharge({...newIncharge, branches});
                              }}
                              className="w-4 h-4 rounded border-slate-300 text-slate-900 focus:ring-slate-900"
                            />
                            <span className="text-sm font-medium text-slate-700">{b.name}</span>
                          </label>
                        ))}
                      </div>
                      {newIncharge.branches.length === 0 && (
                        <p className="text-[10px] text-red-500 font-bold">Please select at least one branch</p>
                      )}
                    </div>
                  ) : (
                    <div className="p-4 bg-slate-50 rounded-xl border border-slate-100">
                      <p className="text-xs font-bold text-slate-400 uppercase mb-2">Accessible Branches</p>
                      <p className="text-sm font-bold text-slate-900">All Branches (Full Access)</p>
                      <div className="flex flex-wrap gap-1 mt-2">
                        {branchesList.map(b => (
                          <span key={b.id} className="px-2 py-0.5 bg-white border border-slate-200 rounded-full text-[10px] font-bold text-slate-600">
                            {b.name}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-400 uppercase">Password</label>
                  <input 
                    type="password" 
                    required
                    minLength={6}
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-slate-900 outline-none transition-all"
                    value={newIncharge.password}
                    onChange={(e) => setNewIncharge({...newIncharge, password: e.target.value})}
                  />
                </div>
                
                <button 
                  type="submit"
                  disabled={isUpdating === 'adding-incharge'}
                  className="w-full py-4 bg-slate-900 text-white font-bold rounded-xl hover:bg-slate-800 transition-all shadow-lg flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  {isUpdating === 'adding-incharge' ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Create Account'}
                </button>
              </form>
            </motion.div>
          </div>
        )}

        {showAddNotice && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowAddNotice(false)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl p-8 max-h-[90vh] overflow-y-auto"
            >
              <div className="flex justify-between items-center mb-6">
                <div className="flex items-center gap-2">
                  <div className="p-2 bg-indigo-50 rounded-xl text-indigo-600">
                    <MessageSquare className="w-5 h-5" />
                  </div>
                  <h3 className="text-xl font-bold text-slate-900">Add New Notice</h3>
                </div>
                <button onClick={() => setShowAddNotice(false)} className="text-slate-400 hover:text-slate-600">
                  <CloseIcon className="w-6 h-6" />
                </button>
              </div>
              
              <form onSubmit={handleAddNotice} className="space-y-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-400 uppercase">Title</label>
                  <input 
                    type="text" 
                    required
                    placeholder="Enter notice title"
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-slate-900 outline-none transition-all font-semibold text-slate-900"
                    value={newNotice.title}
                    onChange={(e) => setNewNotice({...newNotice, title: e.target.value})}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-400 uppercase">Content</label>
                  <textarea 
                    required
                    rows={5}
                    placeholder="Enter notice body and detailed instructions..."
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-slate-900 outline-none transition-all resize-none text-slate-700 leading-relaxed"
                    value={newNotice.content}
                    onChange={(e) => setNewNotice({...newNotice, content: e.target.value})}
                  />
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <label className="text-xs font-bold text-slate-400 uppercase">Select Branches</label>
                    <button
                      type="button"
                      onClick={() => {
                        if (newNotice.branches.length === branchesList.length) {
                          setNewNotice({ ...newNotice, branches: [] });
                        } else {
                          setNewNotice({ ...newNotice, branches: branchesList.map(b => b.name) });
                        }
                      }}
                      className="text-[11px] font-bold text-indigo-600 hover:underline cursor-pointer"
                    >
                      {newNotice.branches.length === branchesList.length ? 'Deselect All' : 'Select All'}
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5 max-h-48 overflow-y-auto p-1">
                    {branchesList.map(b => (
                      <label key={b.id} className="flex items-center gap-2 p-2.5 rounded-xl border border-slate-100 hover:bg-slate-50 cursor-pointer transition-all">
                        <input 
                          type="checkbox"
                          checked={newNotice.branches.includes(b.name)}
                          onChange={(e) => {
                            const branches = e.target.checked 
                              ? [...newNotice.branches, b.name]
                              : newNotice.branches.filter(item => item !== b.name);
                            setNewNotice({...newNotice, branches});
                          }}
                          className="w-4 h-4 rounded border-slate-300 text-slate-900 focus:ring-slate-900"
                        />
                        <span className="text-xs font-medium text-slate-700">{b.name}</span>
                      </label>
                    ))}
                  </div>
                  {newNotice.branches.length === 0 && (
                    <p className="text-[10px] text-red-500 font-bold">Please select at least one branch</p>
                  )}
                </div>
                
                <div className="flex gap-3 pt-4">
                  <button 
                    type="button"
                    onClick={() => setShowAddNotice(false)}
                    className="flex-1 py-3 border border-slate-200 text-slate-600 font-bold rounded-xl hover:bg-slate-50 transition-all text-sm"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit"
                    disabled={isUpdating === 'adding-notice' || newNotice.branches.length === 0}
                    className="flex-1 py-3 bg-slate-900 text-white font-bold rounded-xl hover:bg-slate-800 transition-all shadow-lg flex items-center justify-center gap-2 disabled:opacity-60 text-sm"
                  >
                    {isUpdating === 'adding-notice' ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Send Notice'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}

        {/* Edit Notice Modal */}
        {editingNotice && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setEditingNotice(null)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl p-8 max-h-[90vh] overflow-y-auto"
            >
              <div className="flex justify-between items-center mb-6">
                <div className="flex items-center gap-2">
                  <div className="p-2 bg-indigo-50 rounded-xl text-indigo-600">
                    <Pencil className="w-5 h-5" />
                  </div>
                  <h3 className="text-xl font-bold text-slate-900">Edit Notice</h3>
                </div>
                <button onClick={() => setEditingNotice(null)} className="text-slate-400 hover:text-slate-600">
                  <CloseIcon className="w-6 h-6" />
                </button>
              </div>
              
              <form onSubmit={handleUpdateNotice} className="space-y-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-400 uppercase">Notice Title</label>
                  <input 
                    type="text" 
                    required
                    placeholder="Enter notice title"
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-slate-900 outline-none transition-all font-semibold text-slate-900"
                    value={editingNotice.title}
                    onChange={(e) => setEditingNotice({...editingNotice, title: e.target.value})}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-400 uppercase">Content / Message</label>
                  <textarea 
                    required
                    rows={5}
                    placeholder="Enter notice body and detailed instructions..."
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-slate-900 outline-none transition-all resize-none text-slate-700 leading-relaxed"
                    value={editingNotice.content}
                    onChange={(e) => setEditingNotice({...editingNotice, content: e.target.value})}
                  />
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <label className="text-xs font-bold text-slate-400 uppercase">Target Branches</label>
                    <button
                      type="button"
                      onClick={() => {
                        if (editingNotice.branches.length === branchesList.length) {
                          setEditingNotice({ ...editingNotice, branches: [] });
                        } else {
                          setEditingNotice({ ...editingNotice, branches: branchesList.map(b => b.name) });
                        }
                      }}
                      className="text-[11px] font-bold text-indigo-600 hover:underline cursor-pointer"
                    >
                      {editingNotice.branches.length === branchesList.length ? 'Deselect All' : 'Select All'}
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5 max-h-48 overflow-y-auto p-1">
                    {branchesList.map(b => (
                      <label key={b.id} className="flex items-center gap-2 p-2.5 rounded-xl border border-slate-100 hover:bg-slate-50 cursor-pointer transition-all">
                        <input 
                          type="checkbox"
                          checked={editingNotice.branches.includes(b.name)}
                          onChange={(e) => {
                            const branches = e.target.checked 
                              ? [...editingNotice.branches, b.name]
                              : editingNotice.branches.filter(item => item !== b.name);
                            setEditingNotice({...editingNotice, branches});
                          }}
                          className="w-4 h-4 rounded border-slate-300 text-slate-900 focus:ring-slate-900"
                        />
                        <span className="text-xs font-medium text-slate-700">{b.name}</span>
                      </label>
                    ))}
                  </div>
                  {editingNotice.branches.length === 0 && (
                    <p className="text-[10px] text-red-500 font-bold">Please select at least one branch</p>
                  )}
                </div>
                
                <div className="flex gap-3 pt-4">
                  <button 
                    type="button"
                    onClick={() => setEditingNotice(null)}
                    className="flex-1 py-3 border border-slate-200 text-slate-600 font-bold rounded-xl hover:bg-slate-50 transition-all text-sm"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit"
                    disabled={isUpdating === 'updating-notice' || editingNotice.branches.length === 0}
                    className="flex-1 py-3 bg-slate-900 text-white font-bold rounded-xl hover:bg-slate-800 transition-all shadow-lg flex items-center justify-center gap-2 disabled:opacity-60 text-sm"
                  >
                    {isUpdating === 'updating-notice' ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Save Changes'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Application Detail Modal */}
      <AnimatePresence>
        {selectedApp && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 lg:p-8">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedApp(null)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-4xl bg-white rounded-3xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
            >
              <div className="bg-slate-900 p-6 text-white flex justify-between items-center">
                <div className="flex items-center gap-3">
                  <FileText className="w-6 h-6 text-emerald-400" />
                  <h2 className="text-xl font-bold">Application Details</h2>
                </div>
                <button 
                  onClick={() => setSelectedApp(null)}
                  className="p-2 hover:bg-white/10 rounded-lg transition-colors"
                >
                  <CloseIcon className="w-6 h-6" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-8 space-y-8">

                {/* ── Section 1: Basic Info ── */}
                <div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-2">
                    <span className="w-4 h-px bg-slate-300 inline-block"></span>Student Info
                  </p>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                    <div className="bg-slate-50 rounded-xl p-3 border border-slate-100">
                      <p className="text-[10px] font-bold text-slate-400 uppercase mb-1">Full Name</p>
                      <p className="font-bold text-slate-900 text-sm">{selectedApp.full_name}</p>
                    </div>
                    <div className="bg-slate-50 rounded-xl p-3 border border-slate-100">
                      <p className="text-[10px] font-bold text-slate-400 uppercase mb-1">SID</p>
                      <p className="font-bold text-slate-900 text-sm">{selectedApp.student_id}</p>
                    </div>
                    <div className="bg-slate-50 rounded-xl p-3 border border-slate-100">
                      <p className="text-[10px] font-bold text-slate-400 uppercase mb-1">Trust Branch</p>
                      <p className="font-bold text-slate-900 text-sm">{selectedApp.trust_branch || 'N/A'}</p>
                    </div>
                    <div className="bg-slate-50 rounded-xl p-3 border border-slate-100">
                      <p className="text-[10px] font-bold text-slate-400 uppercase mb-1">College Name</p>
                      <p className="font-bold text-slate-900 text-sm">{selectedApp.college_name || 'N/A'}</p>
                    </div>
                    <div className="bg-slate-50 rounded-xl p-3 border border-slate-100">
                      <p className="text-[10px] font-bold text-slate-400 uppercase mb-1">Pin Number</p>
                      <p className="font-bold text-slate-900 text-sm">{selectedApp.pin_no || 'N/A'}</p>
                    </div>
                    <div className="bg-slate-50 rounded-xl p-3 border border-slate-100">
                      <p className="text-[10px] font-bold text-slate-400 uppercase mb-1">Phone</p>
                      <p className="font-bold text-slate-900 text-sm">{selectedApp.phone_no || (selectedApp as any).phone_number || 'N/A'}</p>
                    </div>
                    <div className="bg-slate-50 rounded-xl p-3 border border-slate-100">
                      <p className="text-[10px] font-bold text-slate-400 uppercase mb-1">Email</p>
                      <p className="font-bold text-slate-900 text-sm break-all">{selectedApp.email || 'N/A'}</p>
                    </div>
                    <div className="bg-slate-50 rounded-xl p-3 border border-slate-100">
                      <p className="text-[10px] font-bold text-slate-400 uppercase mb-1">Requesting For</p>
                      <p className="font-bold text-slate-900 text-sm">{selectedApp.requesting_for || 'N/A'}</p>
                    </div>
                    <div className="bg-slate-50 rounded-xl p-3 border border-slate-100">
                      <p className="text-[10px] font-bold text-slate-400 uppercase mb-1">Date</p>
                      <p className="font-bold text-slate-900 text-sm">{selectedApp.date || 'N/A'}</p>
                    </div>
                  </div>
                </div>

                {/* ── Section 2: Attendance & Academic Year ── */}
                <div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-2">
                    <span className="w-4 h-px bg-slate-300 inline-block"></span>Attendance & Academics
                  </p>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="bg-emerald-50 rounded-xl p-3 border border-emerald-100">
                      <p className="text-[10px] font-bold text-emerald-500 uppercase mb-1">Trust Att. % (Live)</p>
                      <p className="font-bold text-emerald-700 text-lg">
                        {selectedApp.live_trust_attendance !== null && selectedApp.live_trust_attendance !== undefined
                          ? `${parseFloat(String(selectedApp.live_trust_attendance)).toFixed(1)}%`
                          : selectedApp.trust_attendance || 'N/A'}
                      </p>
                    </div>
                    <div className="bg-slate-50 rounded-xl p-3 border border-slate-100">
                      <p className="text-[10px] font-bold text-slate-400 uppercase mb-1">College Att. %</p>
                      <p className="font-bold text-slate-900 text-sm">{selectedApp.college_attendance || 'N/A'}</p>
                    </div>
                    <div className="bg-slate-50 rounded-xl p-3 border border-slate-100">
                      <p className="text-[10px] font-bold text-slate-400 uppercase mb-1">Academic Year</p>
                      <p className="font-bold text-slate-900 text-sm">{selectedApp.academic_year || 'N/A'}</p>
                    </div>
                    {selectedApp.ceep_rank ? (
                      <div className="bg-slate-50 rounded-xl p-3 border border-slate-100">
                        <p className="text-[10px] font-bold text-slate-400 uppercase mb-1">CEEP Rank</p>
                        <p className="font-bold text-slate-900 text-sm">{selectedApp.ceep_rank}</p>
                      </div>
                    ) : null}
                    {selectedApp.ecet_rank ? (
                      <div className="bg-slate-50 rounded-xl p-3 border border-slate-100">
                        <p className="text-[10px] font-bold text-slate-400 uppercase mb-1">ECET Rank</p>
                        <p className="font-bold text-slate-900 text-sm">{selectedApp.ecet_rank}</p>
                      </div>
                    ) : null}
                  </div>
                </div>

                {/* ── Section 3: Academic Records Table ── */}
                {selectedApp.academic_records && selectedApp.academic_records.length > 0 && (
                  <div>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-2">
                      <span className="w-4 h-px bg-slate-300 inline-block"></span>Academic Performance
                    </p>
                    <div className="overflow-x-auto rounded-xl border border-slate-100">
                      <table className="w-full border-collapse text-sm">
                        <thead>
                          <tr className="bg-slate-50">
                            <th className="px-4 py-3 text-left text-xs font-bold text-slate-400 uppercase border-b border-slate-100">Semester / Year</th>
                            <th className="px-4 py-3 text-left text-xs font-bold text-slate-400 uppercase border-b border-slate-100">GPA / CGPA</th>
                            <th className="px-4 py-3 text-left text-xs font-bold text-slate-400 uppercase border-b border-slate-100">Backlogs</th>
                          </tr>
                        </thead>
                        <tbody>
                          {selectedApp.academic_records.map((rec: any, idx: number) => (
                            <tr key={idx} className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/50'}>
                              <td className="px-4 py-3 font-medium text-slate-700 border-b border-slate-50">{rec.semester || '-'}</td>
                              <td className="px-4 py-3 text-slate-700 border-b border-slate-50">{rec.gpa || '-'}</td>
                              <td className="px-4 py-3 border-b border-slate-50">
                                <span className={`font-bold ${parseInt(rec.backlogs) > 0 ? 'text-red-500' : 'text-emerald-600'}`}>
                                  {rec.backlogs || '0'}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* ── Section 4: Contribution ── */}
                {selectedApp.contribution && (
                  <div>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3 flex items-center gap-2">
                      <span className="w-4 h-px bg-slate-300 inline-block"></span>Contribution to Trust
                    </p>
                    <div className="p-4 bg-slate-50 rounded-xl border border-slate-100">
                      <p className="text-sm text-slate-700 leading-relaxed">{selectedApp.contribution}</p>
                    </div>
                  </div>
                )}

                {/* ── Section 5: Attached Document ── */}
                {selectedApp.file_url && (
                  <div>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3 flex items-center gap-2">
                      <span className="w-4 h-px bg-slate-300 inline-block"></span>Attached Document
                    </p>
                    <div className="flex items-center gap-3 p-4 bg-emerald-50 rounded-xl border border-emerald-100">
                      <FileText className="w-5 h-5 text-emerald-600" />
                      <div className="flex-1">
                        <p className="text-xs font-bold text-emerald-900">Request Letter / Supporting Document</p>
                        <p className="text-xs text-emerald-600">Click to open in new tab</p>
                      </div>
                      <a
                        href={selectedApp.file_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-4 py-2 bg-emerald-600 text-white text-xs font-bold rounded-lg hover:bg-emerald-700 transition-all"
                      >
                        View File
                      </a>
                    </div>
                  </div>
                )}

                {/* ── Section 6: Approval History ── */}
                <div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3 flex items-center gap-2">
                    <span className="w-4 h-px bg-slate-300 inline-block"></span>Approval History
                  </p>
                  <div className="space-y-3">
                    {selectedApp.branch_incharge_comment ? (
                      <div className="p-4 bg-slate-50 rounded-xl border border-slate-100">
                        <p className="text-[10px] font-bold text-slate-400 uppercase mb-1">Branch Incharge Comment</p>
                        <p className="text-sm text-slate-700 italic">"{selectedApp.branch_incharge_comment}"</p>
                      </div>
                    ) : null}
                    {selectedApp.super_incharge_comment ? (
                      <div className="p-4 bg-slate-50 rounded-xl border border-slate-100">
                        <p className="text-[10px] font-bold text-slate-400 uppercase mb-1">Super Incharge Comment</p>
                        <p className="text-sm text-slate-700 italic">"{selectedApp.super_incharge_comment}"</p>
                      </div>
                    ) : null}
                    {!selectedApp.branch_incharge_comment && !selectedApp.super_incharge_comment && (
                      <p className="text-xs text-slate-400 italic">No comments from incharges yet.</p>
                    )}
                  </div>
                </div>

              </div>

              {selectedApp.status === 'pending_chairman' && (
                <div className="p-6 bg-slate-50 border-t border-slate-100 flex justify-end gap-4">
                  <button 
                    onClick={() => {
                      handleUpdateStatus(selectedApp.id, 'rejected');
                      setSelectedApp(null);
                    }}
                    className="px-6 py-3 border border-slate-200 text-slate-600 font-bold rounded-xl hover:bg-white transition-all"
                  >
                    Reject Application
                  </button>
                  <button 
                    onClick={() => setShowApprovalModal(true)}
                    className="px-8 py-3 bg-slate-900 text-white font-bold rounded-xl hover:bg-slate-800 transition-all shadow-lg shadow-slate-200"
                  >
                    Accept & Notify Student
                  </button>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Approval Comment Modal */}
      <AnimatePresence>
        {showApprovalModal && selectedApp && (
          <div className="fixed inset-0 z-[120] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowApprovalModal(false)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl p-8"
            >
              <h3 className="text-xl font-bold text-slate-900 mb-4">Final Approval Comment</h3>
              <p className="text-sm text-slate-500 mb-4">Add a final comment (Optional):</p>
              <textarea 
                value={approvalComment}
                onChange={(e) => setApprovalComment(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-slate-100 bg-slate-50 focus:bg-white focus:border-slate-300 outline-none transition-all resize-none mb-6"
                rows={4}
                placeholder="Enter your comment here..."
              />
              <div className="flex gap-4">
                <button 
                  onClick={() => setShowApprovalModal(false)}
                  className="flex-1 py-3 border border-slate-200 text-slate-600 font-bold rounded-xl hover:bg-slate-50 transition-all"
                >
                  Cancel
                </button>
                <button 
                  onClick={() => handleUpdateStatus(selectedApp.id, 'approved')}
                  disabled={isUpdating === selectedApp.id}
                  className="flex-1 py-3 bg-emerald-600 text-white font-bold rounded-xl hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-200 flex items-center justify-center"
                >
                  {isUpdating === selectedApp.id ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Confirm Approval'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Student Detail Modal */}
      <AnimatePresence>
        {selectedStudent && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 lg:p-8">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedStudent(null)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-4xl bg-white rounded-3xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
            >
              <div className="bg-slate-900 p-6 text-white flex justify-between items-center">
                <div className="flex items-center gap-3">
                  <Users className="w-6 h-6 text-emerald-400" />
                  <h2 className="text-xl font-bold">Student Profile</h2>
                </div>
                <button 
                  onClick={() => setSelectedStudent(null)}
                  className="p-2 hover:bg-white/10 rounded-lg transition-colors"
                >
                  <CloseIcon className="w-6 h-6" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-8">
                <div className="flex flex-col md:flex-row items-center md:items-start gap-8 mb-12">
                  <div className="w-32 h-32 rounded-full overflow-hidden bg-slate-100 border-4 border-white shadow-lg flex-shrink-0">
                    {selectedStudent.photo_url ? (
                      <img 
                        src={selectedStudent.photo_url} 
                        alt={selectedStudent.full_name} 
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-slate-300">
                        <Users className="w-12 h-12" />
                      </div>
                    )}
                  </div>
                  <div className="text-center md:text-left pt-4">
                    <h3 className="text-3xl font-bold text-slate-900 mb-1">{selectedStudent.full_name}</h3>
                    <div className="flex flex-wrap items-center justify-center md:justify-start gap-3">
                      <span className="px-3 py-1 bg-emerald-50 text-emerald-600 font-bold rounded-full text-sm">
                        {selectedStudent.trust_id}
                      </span>
                      <span className="px-3 py-1 bg-slate-100 text-slate-600 font-bold rounded-full text-sm">
                        {selectedStudent.trust_branch} Branch
                      </span>
                      <span className={`px-3 py-1 rounded-full text-sm font-bold ${
                        selectedStudent.status === 'Pending' ? 'bg-orange-50 text-orange-600' : 'bg-emerald-50 text-emerald-600'
                      }`}>
                        {selectedStudent.status || 'Active'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
                  {/* Personal Information */}
                  <div className="space-y-6">
                    <div className="flex items-center gap-2 text-slate-400 mb-4">
                      <User className="w-4 h-4" />
                      <span className="text-xs font-bold uppercase tracking-widest">Personal Details</span>
                    </div>
                    <div className="space-y-4">
                      <div>
                        <p className="text-[10px] text-slate-400 font-bold uppercase">Father's Name</p>
                        <p className="text-sm font-bold text-slate-700">{selectedStudent.father_name}</p>
                        {selectedStudent.father_mobile && (
                          <p className="text-xs text-slate-500 flex items-center gap-1">
                            <Phone className="w-3 h-3" />
                            {selectedStudent.father_mobile}
                          </p>
                        )}
                      </div>
                      <div>
                        <p className="text-[10px] text-slate-400 font-bold uppercase">Mother's Name</p>
                        <p className="text-sm font-bold text-slate-700">{selectedStudent.mother_name || 'N/A'}</p>
                        {selectedStudent.mother_mobile && (
                          <p className="text-xs text-slate-500 flex items-center gap-1">
                            <Phone className="w-3 h-3" />
                            {selectedStudent.mother_mobile}
                          </p>
                        )}
                      </div>
                      <div>
                        <p className="text-[10px] text-slate-400 font-bold uppercase">Date of Birth</p>
                        <p className="text-sm font-bold text-slate-700">{selectedStudent.dob || 'N/A'}</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-slate-400 font-bold uppercase">Gender</p>
                        <p className="text-sm font-bold text-slate-700 capitalize">{selectedStudent.gender || 'N/A'}</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-slate-400 font-bold uppercase">Caste / Category</p>
                        <p className="text-sm font-bold text-slate-700">{selectedStudent.cast || 'N/A'}</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-slate-400 font-bold uppercase">Contact</p>
                        <p className="text-sm font-bold text-slate-700">{selectedStudent.mobile_number}</p>
                        <p className="text-xs text-slate-500">{selectedStudent.email}</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-slate-400 font-bold uppercase">Address</p>
                        <p className="text-sm font-medium text-slate-700 leading-relaxed">{selectedStudent.address || 'N/A'}</p>
                      </div>
                    </div>
                  </div>

                  {/* SSC Details */}
                  <div className="space-y-6">
                    <div className="flex items-center gap-2 text-slate-400 mb-4">
                      <School className="w-4 h-4" />
                      <span className="text-xs font-bold uppercase tracking-widest">SSC Details</span>
                    </div>
                    <div className="space-y-4">
                      <div>
                        <p className="text-[10px] text-slate-400 font-bold uppercase">School Name</p>
                        <p className="text-sm font-bold text-slate-700">{selectedStudent.ssc_school || 'N/A'}</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-slate-400 font-bold uppercase">Board</p>
                        <p className="text-sm font-bold text-slate-700">{selectedStudent.ssc_board || 'N/A'}</p>
                      </div>
                      <div className="flex gap-8">
                        <div>
                          <p className="text-[10px] text-slate-400 font-bold uppercase">Year</p>
                          <p className="text-sm font-bold text-slate-700">{selectedStudent.ssc_year || 'N/A'}</p>
                        </div>
                        <div>
                          <p className="text-[10px] text-slate-400 font-bold uppercase">Percentage</p>
                          <p className="text-sm font-bold text-slate-700">{selectedStudent.ssc_percentage}%</p>
                        </div>
                      </div>
                      <div className="pt-4 border-t border-slate-100">
                        <p className="text-[10px] text-slate-400 font-bold uppercase">Registration Date</p>
                        <p className="text-sm font-bold text-slate-700">
                          {selectedStudent.created_at ? new Date(selectedStudent.created_at).toLocaleString() : 'N/A'}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Diploma or Intermediate */}
                  {(() => {
                    const isDiplomaPrior = selectedStudent.course_type === 'diploma' || 
                      selectedStudent.university_name === 'diploma' || (
                      selectedStudent.university_name !== 'intermediate' && 
                      !!selectedStudent.pin_number && (
                        selectedStudent.pin_number.toLowerCase().includes('lh') || 
                        selectedStudent.pin_number.length > 8 ||
                        (!!selectedStudent.branch && ['DECE', 'DCME', 'DME', 'DCE', 'DEEE'].some(b => selectedStudent.branch?.toUpperCase().includes(b)))
                      )
                    );
                    const isBtechOrDegree = selectedStudent.course_type === 'btech' || selectedStudent.course_type === 'degree';
                    
                    return (
                      <>
                        <div className="space-y-6">
                          <div className="flex items-center gap-2 text-slate-400 mb-4">
                            <BookOpen className="w-4 h-4 text-blue-500" />
                            <span className="text-xs font-extrabold uppercase tracking-widest text-slate-600">
                              {isDiplomaPrior ? 'Diploma Details (Polytechnic)' : 'Intermediate Details (10+2)'}
                            </span>
                          </div>
                          <div className="space-y-4">
                            {(selectedStudent.college_name || selectedStudent.branch || selectedStudent.pin_number) ? (
                              <div className="p-5 bg-blue-50/55 rounded-2xl border border-blue-100">
                                <p className="text-xs font-bold text-slate-400 uppercase tracking-tight mb-1">
                                  {isDiplomaPrior ? 'Diploma College Name' : 'Junior College Name'}
                                </p>
                                <p className="text-sm font-bold text-blue-950">{selectedStudent.college_name || 'N/A'}</p>
                                
                                <p className="text-xs font-bold text-slate-400 uppercase tracking-tight mt-3 mb-1">
                                  {isDiplomaPrior ? 'Branch / Specialization' : 'Group (e.g. MPC, BiPC)'}
                                </p>
                                <p className="text-xs text-blue-800 font-semibold">{selectedStudent.branch || 'N/A'}</p>
                                
                                {selectedStudent.year_of_joining && (
                                  <>
                                    <p className="text-xs font-bold text-slate-400 uppercase tracking-tight mt-3 mb-0.5">Year of Joining</p>
                                    <p className="text-[11px] font-bold text-slate-700">{selectedStudent.year_of_joining}</p>
                                  </>
                                )}
                                {selectedStudent.pin_number && (
                                  <>
                                    <p className="text-xs font-bold text-slate-400 uppercase tracking-tight mt-3 mb-0.5">
                                      {isDiplomaPrior ? 'Diploma Roll No (PIN)' : 'Hall Ticket Number'}
                                    </p>
                                    <p className="text-[11px] font-mono font-bold text-indigo-700">{selectedStudent.pin_number}</p>
                                  </>
                                )}
                                {selectedStudent.diploma_percentage && (
                                  <>
                                    <p className="text-xs font-bold text-slate-400 uppercase tracking-tight mt-3 mb-0.5">
                                      {isDiplomaPrior ? 'Aggregate percentage' : 'Intermediate score %'}
                                    </p>
                                    <p className="text-xs font-extrabold text-blue-700">{selectedStudent.diploma_percentage}%</p>
                                  </>
                                )}
                              </div>
                            ) : (
                              <div className="text-xs text-slate-400 italic p-4 bg-slate-50 rounded-xl border border-slate-100">Not Provided</div>
                            )}
                          </div>
                        </div>

                        {/* Current course details (B-tech or Degree) */}
                        {isBtechOrDegree && (
                          <div className="space-y-6">
                            <div className="flex items-center gap-2 text-slate-400 mb-4">
                              <GraduationCap className="w-4 h-4 text-purple-500" />
                              <span className="text-xs font-extrabold uppercase tracking-widest text-slate-600">
                                {selectedStudent.course_type === 'btech' ? 'B-Tech UG Details' : 'Degree UG Details'}
                              </span>
                            </div>
                            <div className="space-y-4">
                              {(selectedStudent.btech_college || selectedStudent.btech_branch || selectedStudent.btech_pin) ? (
                                <div className="p-5 bg-purple-50/55 rounded-2xl border border-purple-100">
                                  <p className="text-xs font-bold text-slate-400 uppercase tracking-tight mb-1">
                                    {selectedStudent.course_type === 'btech' ? 'B-Tech College Name' : 'Degree College Name'}
                                  </p>
                                  <p className="text-sm font-bold text-purple-950">{selectedStudent.btech_college || 'N/A'}</p>
                                  
                                  <p className="text-xs font-bold text-slate-400 uppercase tracking-tight mt-3 mb-1">
                                    {selectedStudent.course_type === 'btech' ? 'Engineering Branch' : 'Course Group / Branch'}
                                  </p>
                                  <p className="text-xs text-purple-800 font-semibold">{selectedStudent.btech_branch || 'N/A'}</p>
                                  
                                  {selectedStudent.btech_year && (
                                    <>
                                      <p className="text-xs font-bold text-slate-400 uppercase tracking-tight mt-3 mb-0.5">Current Year of Study</p>
                                      <p className="text-xs font-extrabold text-indigo-700">{selectedStudent.btech_year}</p>
                                    </>
                                  )}
                                  {selectedStudent.btech_pin && (
                                    <>
                                      <p className="text-xs font-bold text-slate-400 uppercase tracking-tight mt-3 mb-0.5">
                                        College PIN / Roll Number
                                      </p>
                                      <p className="text-[11px] font-mono font-bold text-purple-700">{selectedStudent.btech_pin}</p>
                                    </>
                                  )}
                                </div>
                              ) : (
                                <div className="text-xs text-slate-400 italic p-4 bg-slate-50 rounded-xl border border-slate-100">Not Provided</div>
                              )}
                            </div>
                          </div>
                        )}
                      </>
                    );
                  })()}
                </div>
              </div>

              <div className="p-6 bg-slate-50 border-t border-slate-100 flex justify-end">
                <button 
                  onClick={() => {
                    setEditingStudent(selectedStudent);
                    setSelectedStudent(null);
                  }}
                  className="px-8 py-3 bg-slate-900 text-white font-bold rounded-xl hover:bg-slate-800 transition-all shadow-lg shadow-slate-200 flex items-center gap-2"
                >
                  <Pencil className="w-4 h-4" />
                  <span>Edit Profile</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Edit Student Modal */}
      <AnimatePresence>
        {editingStudent && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 lg:p-8">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setEditingStudent(null)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-4xl bg-white rounded-3xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
            >
              <div className="bg-slate-900 p-6 text-white flex justify-between items-center">
                <div className="flex items-center gap-3">
                  <Pencil className="w-6 h-6 text-emerald-400" />
                  <h2 className="text-xl font-bold">Edit Student Profile</h2>
                </div>
                <button 
                  onClick={() => setEditingStudent(null)}
                  className="p-2 hover:bg-white/10 rounded-lg transition-colors"
                >
                  <CloseIcon className="w-6 h-6" />
                </button>
              </div>

              <form onSubmit={handleUpdateStudent} className="flex-1 overflow-y-auto p-8 space-y-8">
                {/* Personal Details */}
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                      <User className="w-4 h-4 text-blue-500" />
                      Personal Details
                    </h3>
                    <button
                      type="button"
                      onClick={() => setShowRecapture(true)}
                      className="flex items-center gap-2 px-4 py-2 bg-slate-100 text-slate-700 rounded-xl hover:bg-slate-200 transition-all text-xs font-bold"
                    >
                      <Camera className="w-4 h-4" />
                      Recapture Face
                    </button>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-400 uppercase">Full Name</label>
                      <input 
                        type="text" required
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-slate-900 outline-none transition-all font-medium"
                        value={editingStudent.full_name || ''}
                        onChange={(e) => setEditingStudent({...editingStudent, full_name: e.target.value})}
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-400 uppercase">Father's Name</label>
                      <input 
                        type="text" required
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-slate-900 outline-none transition-all font-medium"
                        value={editingStudent.father_name || ''}
                        onChange={(e) => setEditingStudent({...editingStudent, father_name: e.target.value})}
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-400 uppercase">Father Mobile</label>
                      <input 
                        type="tel"
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-slate-900 outline-none transition-all font-medium"
                        value={editingStudent.father_mobile || ''}
                        onChange={(e) => setEditingStudent({...editingStudent, father_mobile: e.target.value})}
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-400 uppercase">Mother's Name</label>
                      <input 
                        type="text"
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-slate-900 outline-none transition-all font-medium"
                        value={editingStudent.mother_name || ''}
                        onChange={(e) => setEditingStudent({...editingStudent, mother_name: e.target.value})}
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-400 uppercase">Mother Mobile</label>
                      <input 
                        type="tel"
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-slate-900 outline-none transition-all font-medium"
                        value={editingStudent.mother_mobile || ''}
                        onChange={(e) => setEditingStudent({...editingStudent, mother_mobile: e.target.value})}
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-400 uppercase">DOB</label>
                      <input 
                        type="date" required
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-slate-900 outline-none transition-all font-medium"
                        value={editingStudent.dob || ''}
                        onChange={(e) => setEditingStudent({...editingStudent, dob: e.target.value})}
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-400 uppercase">Gender</label>
                      <select 
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-slate-900 outline-none transition-all font-medium"
                        value={editingStudent.gender || 'male'}
                        onChange={(e) => setEditingStudent({...editingStudent, gender: e.target.value})}
                      >
                        <option value="male">Male</option>
                        <option value="female">Female</option>
                        <option value="other">Other</option>
                      </select>
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-400 uppercase">Caste / Category</label>
                      <select 
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-slate-900 outline-none transition-all font-medium"
                        value={editingStudent.cast || ''}
                        onChange={(e) => setEditingStudent({...editingStudent, cast: e.target.value})}
                      >
                        <option value="">Select Caste</option>
                        <option value="SC">SC</option>
                        <option value="ST">ST</option>
                        <option value="BC-A">BC-A</option>
                        <option value="BC-B">BC-B</option>
                        <option value="BC-C">BC-C</option>
                        <option value="BC-D">BC-D</option>
                        <option value="OBC">OBC</option>
                        <option value="OC">OC</option>
                      </select>
                    </div>
                    {(() => {
                      const is10thClass = (editingStudent.class_standard || '').toLowerCase().trim() === '10th' || (editingStudent.course_type || '').toLowerCase().trim() === '10th';
                      return (
                        <>
                          <div className="space-y-2">
                            <label className="text-xs font-bold text-slate-400 uppercase flex items-center justify-between">
                              <span>Student Mobile</span>
                              {is10thClass ? (
                                <span className="text-[11px] text-emerald-600 font-semibold lowercase tracking-normal bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">Optional for 10th</span>
                              ) : (
                                <span className="text-[11px] text-red-500 font-semibold tracking-normal">* Required</span>
                              )}
                            </label>
                            <input 
                              type="tel"
                              required={!is10thClass}
                              placeholder={is10thClass ? "Optional for 10th Class" : "Enter 10-digit mobile number"}
                              className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-slate-900 outline-none transition-all font-medium"
                              value={editingStudent.mobile_number || ''}
                              onChange={(e) => setEditingStudent({...editingStudent, mobile_number: e.target.value})}
                            />
                          </div>
                          <div className="md:col-span-2 space-y-2">
                            <label className="text-xs font-bold text-slate-400 uppercase flex items-center justify-between">
                              <span>Student Email</span>
                              {is10thClass ? (
                                <span className="text-[11px] text-emerald-600 font-semibold lowercase tracking-normal bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">Optional for 10th</span>
                              ) : (
                                <span className="text-[11px] text-red-500 font-semibold tracking-normal">* Required</span>
                              )}
                            </label>
                            <input 
                              type="email"
                              required={!is10thClass}
                              placeholder={is10thClass ? "Optional for 10th Class" : "student@example.com"}
                              className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-slate-900 outline-none transition-all font-medium"
                              value={editingStudent.email || ''}
                              onChange={(e) => setEditingStudent({...editingStudent, email: e.target.value})}
                            />
                          </div>
                        </>
                      );
                    })()}
                    <div className="space-y-2">
                       <label className="text-xs font-bold text-slate-400 uppercase">Trust Branch</label>
                       <select 
                         className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-slate-900 outline-none transition-all font-medium"
                         value={editingStudent.trust_branch || ''}
                         onChange={(e) => setEditingStudent({...editingStudent, trust_branch: e.target.value})}
                       >
                         <option value="">Select Branch</option>
                         {branchesList.map(b => (
                           <option key={b.id} value={b.name}>{b.name}</option>
                         ))}
                       </select>
                     </div>
                    <div className="md:col-span-3 space-y-2">
                      <label className="text-xs font-bold text-slate-400 uppercase">Address</label>
                      <textarea 
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-slate-900 outline-none transition-all font-medium resize-none"
                        rows={2}
                        value={editingStudent.address || ''}
                        onChange={(e) => setEditingStudent({...editingStudent, address: e.target.value})}
                      />
                    </div>
                  </div>
                </div>

                {/* SSC Details */}
                <div className="space-y-4">
                  <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <School className="w-4 h-4 text-green-500" />
                    SSC Details
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                    <div className="md:col-span-2 space-y-2">
                      <label className="text-xs font-bold text-slate-400 uppercase">School Name</label>
                      <input 
                        type="text"
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-slate-900 outline-none transition-all font-medium"
                        value={editingStudent.ssc_school || ''}
                        onChange={(e) => setEditingStudent({...editingStudent, ssc_school: e.target.value})}
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-400 uppercase">Board</label>
                      <input 
                        type="text"
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-slate-900 outline-none transition-all font-medium"
                        value={editingStudent.ssc_board || ''}
                        onChange={(e) => setEditingStudent({...editingStudent, ssc_board: e.target.value})}
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-400 uppercase">Year</label>
                      <input 
                        type="number"
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-slate-900 outline-none transition-all font-medium"
                        value={editingStudent.ssc_year || ''}
                        onChange={(e) => setEditingStudent({...editingStudent, ssc_year: e.target.value ? parseInt(e.target.value) : undefined})}
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-400 uppercase">Percentage</label>
                      <input 
                        type="number" step="0.01"
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-slate-900 outline-none transition-all font-medium"
                        value={editingStudent.ssc_percentage || ''}
                        onChange={(e) => setEditingStudent({...editingStudent, ssc_percentage: e.target.value ? parseFloat(e.target.value) : undefined})}
                      />
                    </div>
                  </div>
                </div>

                {/* Academic Setting / Course Type */}
                <div className="space-y-4">
                  <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <GraduationCap className="w-4 h-4 text-purple-500" />
                    Academic Settings
                  </h3>
                  <div className={`grid grid-cols-1 ${(() => {
                    const cs = editingStudent.class_standard || '';
                    const hasYear = cs !== '10th';
                    return hasYear ? 'md:grid-cols-3' : 'md:grid-cols-2';
                  })()} gap-6`}>
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-400 uppercase">Class / Course / Student Level</label>
                      <select 
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-slate-900 outline-none transition-all font-medium bg-white"
                        value={(() => {
                          const cs = editingStudent.class_standard;
                          if (cs) {
                            if (cs === 'btech') return 'b-tech';
                            if (cs === 'intermediate') return 'intermediater';
                            return cs;
                          }
                          const ct = editingStudent.course_type;
                          if (ct) {
                            if (ct === 'btech') return 'b-tech';
                            if (ct === 'intermediate') return 'intermediater';
                            return ct;
                          }
                          return 'diploma';
                        })()}
                        onChange={(e) => {
                          const val = e.target.value;
                          let ct: 'diploma' | 'btech' | 'intermediate' | 'degree' = 'diploma';
                          if (val === 'b-tech') {
                            ct = 'btech';
                            setUgQualType('btech');
                          } else if (val === 'intermediater') {
                            ct = 'intermediate';
                            setPriorQualType('intermediate');
                          } else if (val === 'degree') {
                            ct = 'degree';
                            setUgQualType('degree');
                          } else if (val === 'diploma' || val === 'diploma 1st year') {
                            ct = 'diploma';
                            setPriorQualType('diploma');
                          }
                          setEditingStudent({
                            ...editingStudent,
                            class_standard: val,
                            course_type: ct
                          });
                        }}
                      >
                        <option value="10th">10th Class</option>
                        <option value="diploma 1st year">Diploma 1st Year</option>
                        <option value="diploma">Diploma</option>
                        <option value="intermediater">Intermediate</option>
                        <option value="b-tech">B-Tech</option>
                        <option value="degree">Degree</option>
                      </select>
                    </div>
                    {(() => {
                      const cs = editingStudent.class_standard || '';
                      const ct = editingStudent.course_type || '';
                      
                      const currentLevel = (() => {
                        if (cs) {
                          if (cs === 'btech') return 'b-tech';
                          if (cs === 'intermediate') return 'intermediater';
                          return cs;
                        }
                        if (ct) {
                          if (ct === 'btech') return 'b-tech';
                          if (ct === 'intermediate') return 'intermediater';
                          return ct;
                        }
                        return 'diploma';
                      })();

                      if (currentLevel === '10th') return null;

                      return (
                        <div className="space-y-2">
                          <label className="text-xs font-bold text-slate-400 uppercase">Current Year of Study</label>
                          <select 
                            className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-slate-900 outline-none transition-all font-medium bg-white"
                            value={editingStudent.btech_year || '1st'}
                            onChange={(e) => setEditingStudent({...editingStudent, btech_year: e.target.value})}
                          >
                            <option value="1st">1st Year</option>
                            <option value="2nd">2nd Year</option>
                            {['diploma', 'b-tech', 'degree', 'diploma 1st year'].includes(currentLevel) && (
                              <option value="3rd">3rd Year</option>
                            )}
                            {['b-tech', 'degree'].includes(currentLevel) && (
                              <option value="4th">4th Year</option>
                            )}
                          </select>
                        </div>
                      );
                    })()}
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-400 uppercase">Status</label>
                      <select 
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-slate-900 outline-none transition-all font-medium"
                        value={editingStudent.status || 'Active'}
                        onChange={(e) => setEditingStudent({...editingStudent, status: e.target.value})}
                      >
                        <option value="Active">Active</option>
                        <option value="Pending">Pending</option>
                        <option value="Suspended">Suspended</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* Diploma or Intermediate Details */}
                <div className="space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-2">
                    <h3 className="text-sm font-bold text-slate-950 flex items-center gap-2">
                      <BookOpen className="w-4 h-4 text-blue-500" />
                      <span>{priorQualType === 'diploma' ? 'Diploma Details (Polytechnic)' : 'Intermediate Details (10+2)'}</span>
                    </h3>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">Level:</span>
                      <select 
                        className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-bold focus:border-blue-500 outline-none bg-white text-slate-700 shadow-sm transition-all"
                        value={priorQualType}
                        onChange={(e) => {
                          const val = e.target.value as 'diploma' | 'intermediate';
                          setPriorQualType(val);
                          if (editingStudent.course_type === 'diploma' || editingStudent.course_type === 'intermediate') {
                            setEditingStudent({ 
                              ...editingStudent, 
                              course_type: val,
                              class_standard: val === 'intermediate' ? 'intermediater' : 'diploma',
                              university_name: val
                            });
                          } else {
                            setEditingStudent({
                              ...editingStudent,
                              university_name: val
                            });
                          }
                        }}
                      >
                        <option value="intermediate">Intermediate (10+2)</option>
                        <option value="diploma">Diploma (Polytechnic)</option>
                      </select>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6 p-5 bg-blue-50/50 rounded-2xl border border-blue-100">
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-blue-500 uppercase">
                        {priorQualType === 'diploma' ? 'Diploma College Name' : 'Intermediate Junior College'}
                      </label>
                      <input 
                        type="text"
                        className="w-full px-4 py-3 rounded-xl border border-blue-200 focus:border-blue-900 outline-none transition-all font-medium bg-white text-sm"
                        value={editingStudent.college_name || ''}
                        onChange={(e) => setEditingStudent({...editingStudent, college_name: e.target.value})}
                        placeholder={priorQualType === 'diploma' ? 'Enter Diploma college name' : 'Enter Junior college name'}
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-blue-500 uppercase">
                        {priorQualType === 'diploma' ? 'Diploma Branch' : 'Group (e.g. MPC, BiPC)'}
                      </label>
                      <input 
                        type="text"
                        className="w-full px-4 py-3 rounded-xl border border-blue-200 focus:border-blue-900 outline-none transition-all font-medium bg-white text-sm"
                        value={editingStudent.branch || ''}
                        onChange={(e) => setEditingStudent({...editingStudent, branch: e.target.value})}
                        placeholder={priorQualType === 'diploma' ? 'e.g. DCME, DECE' : 'e.g. MPC, BiPC, CEC'}
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-blue-500 uppercase">
                        {priorQualType === 'diploma' ? 'Diploma PIN/Roll No' : 'Hall Ticket Number'}
                      </label>
                      <input 
                        type="text"
                        className="w-full px-4 py-3 rounded-xl border border-blue-200 focus:border-blue-900 outline-none transition-all font-medium bg-white text-sm"
                        value={editingStudent.pin_number || ''}
                        onChange={(e) => setEditingStudent({...editingStudent, pin_number: e.target.value})}
                        placeholder="Enter roll number/PIN"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-blue-500 uppercase">Year of Joining</label>
                      <input 
                        type="number"
                        className="w-full px-4 py-3 rounded-xl border border-blue-200 focus:border-blue-900 outline-none transition-all font-medium bg-white text-sm"
                        value={editingStudent.year_of_joining || ''}
                        onChange={(e) => setEditingStudent({...editingStudent, year_of_joining: e.target.value ? parseInt(e.target.value) : undefined})}
                        placeholder="e.g. 2022"
                      />
                    </div>
                    <div className="space-y-2 col-span-2">
                      <label className="text-xs font-bold text-blue-500 uppercase">
                        {priorQualType === 'diploma' ? 'Aggregate Percentage' : 'Intermediate Marks %'}
                      </label>
                      <input 
                        type="number" step="0.01"
                        className="w-full px-4 py-3 rounded-xl border border-blue-200 focus:border-blue-900 outline-none transition-all font-medium bg-white text-sm"
                        value={editingStudent.diploma_percentage || ''}
                        onChange={(e) => setEditingStudent({...editingStudent, diploma_percentage: e.target.value ? parseFloat(e.target.value) : undefined})}
                        placeholder="e.g. 85.50"
                      />
                    </div>
                  </div>
                </div>

                {/* B-Tech or Degree Details (Only visible for B-Tech or Degree/UG categories) */}
                {(editingStudent.course_type === 'btech' || editingStudent.course_type === 'degree') && (
                  <div className="space-y-4 pt-2">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-2">
                      <h3 className="text-sm font-bold text-slate-950 flex items-center gap-2">
                        <GraduationCap className="w-4 h-4 text-purple-500" />
                        <span>{ugQualType === 'btech' ? 'B-Tech UG Details' : 'Degree UG Details'}</span>
                      </h3>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-5 bg-purple-50/50 rounded-2xl border border-purple-100">
                      <div className="space-y-2">
                        <label className="text-xs font-bold text-purple-500 uppercase">
                          {ugQualType === 'btech' ? 'B-Tech College Name' : 'Degree College Name'}
                        </label>
                        <input 
                          type="text"
                          className="w-full px-4 py-3 rounded-xl border border-purple-200 focus:border-purple-900 outline-none transition-all font-medium bg-white text-sm"
                          value={editingStudent.btech_college || ''}
                          onChange={(e) => setEditingStudent({...editingStudent, btech_college: e.target.value})}
                          placeholder={ugQualType === 'btech' ? 'Enter B.Tech college name' : 'Enter Degree college name'}
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-xs font-bold text-purple-500 uppercase">
                          {ugQualType === 'btech' ? 'Branch (e.g. CSE, ECE)' : 'Course / Group (e.g. B.Com, B.Sc)'}
                        </label>
                        <input 
                          type="text"
                          className="w-full px-4 py-3 rounded-xl border border-purple-200 focus:border-purple-900 outline-none transition-all font-medium bg-white text-sm"
                          value={editingStudent.btech_branch || ''}
                          onChange={(e) => setEditingStudent({...editingStudent, btech_branch: e.target.value})}
                          placeholder={ugQualType === 'btech' ? 'e.g. Computer Science' : 'e.g. B.Sc Electronics'}
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-xs font-bold text-purple-500 uppercase">Current Year of Study</label>
                        <select 
                          className="w-full px-4 py-3 rounded-xl border border-purple-200 focus:border-purple-900 outline-none transition-all font-medium bg-white text-sm"
                          value={editingStudent.btech_year || '1st'}
                          onChange={(e) => setEditingStudent({...editingStudent, btech_year: e.target.value})}
                        >
                          <option value="1st">1st Year</option>
                          <option value="2nd">2nd Year</option>
                          <option value="3rd">3rd Year</option>
                          <option value="4th">4th Year</option>
                          <option value="N/A">N/A</option>
                        </select>
                      </div>
                      <div className="space-y-2">
                        <label className="text-xs font-bold text-purple-500 uppercase">
                          {ugQualType === 'btech' ? 'B-Tech PIN / Roll number' : 'UG University Serial/PIN'}
                        </label>
                        <input 
                          type="text"
                          className="w-full px-4 py-3 rounded-xl border border-purple-200 focus:border-purple-900 outline-none transition-all font-medium bg-white text-sm"
                          value={editingStudent.btech_pin || ''}
                          onChange={(e) => setEditingStudent({...editingStudent, btech_pin: e.target.value})}
                          placeholder="Enter PIN / Enrollment number"
                        />
                      </div>
                    </div>
                  </div>
                )}

                <div className="flex gap-4 pt-6">
                  <button 
                    type="button"
                    onClick={() => setEditingStudent(null)}
                    className="flex-1 py-3 border border-slate-200 text-slate-600 font-bold rounded-xl hover:bg-slate-50 transition-all"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit"
                    disabled={isUpdating === editingStudent.id}
                    className="flex-1 py-3 bg-slate-900 text-white font-bold rounded-xl hover:bg-slate-800 transition-all shadow-lg shadow-slate-200 disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    {isUpdating === editingStudent.id ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : (
                      <>
                        <Check className="w-5 h-5" />
                        <span>Save Changes</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Face Recapture Modal */}
      <AnimatePresence>
        {showRecapture && editingStudent && (
          <div className="fixed inset-0 z-[120] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowRecapture(false)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <div className="relative w-full max-w-md">
              <button 
                onClick={() => setShowRecapture(false)}
                className="absolute -top-12 right-0 p-2 text-white hover:text-slate-200 transition-colors z-10"
              >
                <CloseIcon className="w-8 h-8" />
              </button>
              <FaceRegistration 
                studentId={editingStudent.id}
                onSuccess={() => {
                  setShowRecapture(false);
                  fetchStudents(); // Refresh data to get new photo_url
                }}
                title="Recapture Face"
                subtitle="Update student's biometric data"
                className="bg-transparent p-0 flex items-center justify-center"
              />
            </div>
          </div>
        )}
      </AnimatePresence>

      {/* Logout Confirmation Modal */}
      <AnimatePresence>
        {showLogoutConfirm && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowLogoutConfirm(false)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl overflow-hidden p-8 text-center"
            >
              <div className="w-16 h-16 bg-red-50 rounded-full flex items-center justify-center text-red-600 mx-auto mb-6">
                <LogOut className="w-8 h-8" />
              </div>
              <h2 className="text-2xl font-bold text-slate-900 mb-2">Confirm Logout</h2>
              <p className="text-slate-500 mb-8">Are you sure you want to log out of the PSS Admin Dashboard?</p>
              
              <div className="flex gap-4">
                <button 
                  onClick={() => setShowLogoutConfirm(false)}
                  className="flex-1 py-3 border border-slate-200 text-slate-600 font-bold rounded-xl hover:bg-slate-50 transition-all"
                >
                  Cancel
                </button>
                <button 
                  onClick={confirmLogout}
                  className="flex-1 py-3 bg-red-600 text-white font-bold rounded-xl hover:bg-red-700 transition-all shadow-lg shadow-red-100"
                >
                  Logout
                </button>
              </div>
            </motion.div>
          </div>
        )}

        {isAddingBranch && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsAddingBranch(false)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl p-8 max-h-[90vh] overflow-y-auto"
            >
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-xl font-bold text-slate-900">Add New Branch</h3>
                <button onClick={() => setIsAddingBranch(false)} className="text-slate-400 hover:text-slate-600">
                  <CloseIcon className="w-6 h-6" />
                </button>
              </div>
              
              <form onSubmit={handleAddBranch} className="space-y-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-400 uppercase">Branch Name</label>
                  <input 
                    type="text" 
                    required
                    autoFocus
                    placeholder="e.g. Miyapur"
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-slate-900 outline-none transition-all"
                    value={newBranchData.name}
                    onChange={(e) => setNewBranchData({...newBranchData, name: e.target.value})}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-400 uppercase">Latitude</label>
                    <input 
                      type="number" 
                      step="any"
                      placeholder="17.1234"
                      className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-slate-900 outline-none transition-all font-mono"
                      value={newBranchData.latitude}
                      onChange={(e) => setNewBranchData({...newBranchData, latitude: e.target.value})}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-400 uppercase">Longitude</label>
                    <input 
                      type="number" 
                      step="any"
                      placeholder="78.5678"
                      className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-slate-900 outline-none transition-all font-mono"
                      value={newBranchData.longitude}
                      onChange={(e) => setNewBranchData({...newBranchData, longitude: e.target.value})}
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-400 uppercase">Radius (meters)</label>
                  <input 
                    type="number" 
                    placeholder="100"
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-slate-900 outline-none transition-all font-mono"
                    value={newBranchData.radius}
                    onChange={(e) => setNewBranchData({...newBranchData, radius: e.target.value})}
                  />
                </div>
                
                <div className="flex gap-3 pt-2">
                  <button 
                    type="button"
                    onClick={() => setIsAddingBranch(false)}
                    className="flex-1 py-3 border border-slate-200 text-slate-600 font-bold rounded-xl hover:bg-slate-50 transition-all"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit"
                    disabled={isUpdating === 'adding-branch'}
                    className="flex-1 py-3 bg-slate-900 text-white font-bold rounded-xl hover:bg-slate-800 transition-all shadow-lg flex items-center justify-center gap-2 disabled:opacity-60"
                  >
                    {isUpdating === 'adding-branch' ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Add Branch'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}

        {editingBranch && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setEditingBranch(null)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl p-8 max-h-[90vh] overflow-y-auto"
            >
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-xl font-bold text-slate-900">Edit Branch Geofence</h3>
                <button onClick={() => setEditingBranch(null)} className="text-slate-400 hover:text-slate-600">
                  <CloseIcon className="w-6 h-6" />
                </button>
              </div>
              
              <form onSubmit={handleUpdateBranch} className="space-y-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-400 uppercase">Branch Name</label>
                  <input 
                    type="text" 
                    required
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-slate-900 outline-none transition-all font-bold"
                    value={editingBranch.name}
                    onChange={(e) => setEditingBranch({...editingBranch, name: e.target.value})}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-400 uppercase">Latitude</label>
                    <input 
                      type="number" 
                      step="any"
                      placeholder="17.1234"
                      className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-slate-900 outline-none transition-all font-mono"
                      value={editingBranch.latitude || ''}
                      onChange={(e) => setEditingBranch({...editingBranch, latitude: parseFloat(e.target.value)})}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-400 uppercase">Longitude</label>
                    <input 
                      type="number" 
                      step="any"
                      placeholder="78.5678"
                      className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-slate-900 outline-none transition-all font-mono"
                      value={editingBranch.longitude || ''}
                      onChange={(e) => setEditingBranch({...editingBranch, longitude: parseFloat(e.target.value)})}
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-400 uppercase">Radius (meters)</label>
                  <input 
                    type="number" 
                    placeholder="100"
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-slate-900 outline-none transition-all font-mono"
                    value={editingBranch.radius || ''}
                    onChange={(e) => setEditingBranch({...editingBranch, radius: parseFloat(e.target.value)})}
                  />
                </div>
                
                <div className="flex gap-3 pt-2">
                  <button 
                    type="button"
                    onClick={() => setEditingBranch(null)}
                    className="flex-1 py-3 border border-slate-200 text-slate-600 font-bold rounded-xl hover:bg-slate-50 transition-all"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit"
                    disabled={isUpdating === 'updating-branch'}
                    className="flex-1 py-3 bg-slate-900 text-white font-bold rounded-xl hover:bg-slate-800 transition-all shadow-lg flex items-center justify-center gap-2 disabled:opacity-60"
                  >
                    {isUpdating === 'updating-branch' ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Update Geofence'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {studentToDelete && (
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4 z-50">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-2xl p-6 max-w-sm w-full shadow-xl border border-slate-100"
            >
              <div className="flex flex-col items-center text-center space-y-4">
                <div className="w-12 h-12 bg-red-50 rounded-full flex items-center justify-center text-red-650">
                  <Trash2 className="w-6 h-6 text-red-600" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-lg font-bold text-slate-900">Delete Student?</h3>
                  <p className="text-sm text-slate-500 leading-relaxed">
                    Are you sure you want to delete this student? This action is permanent and cannot be undone.
                  </p>
                </div>
                <div className="flex gap-3 w-full pt-2">
                  <button 
                    onClick={() => setStudentToDelete(null)}
                    className="flex-1 py-3 border border-slate-200 text-slate-600 font-bold rounded-xl hover:bg-slate-50 transition-all font-sans"
                  >
                    Cancel
                  </button>
                  <button 
                    onClick={async () => {
                      const id = studentToDelete;
                      setStudentToDelete(null);
                      await handleDeleteStudent(id);
                    }}
                    className="flex-1 py-3 bg-red-600 text-white font-bold rounded-xl hover:bg-red-700 transition-all shadow-md flex items-center justify-center font-sans"
                  >
                    Yes, Delete
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
