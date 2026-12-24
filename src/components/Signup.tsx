import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, User, GraduationCap, Building2, Calendar, Hash, Percent, School, Phone, Mail, MapPin, CheckCircle2, AlertCircle, Loader2, Lock, Sparkles, Shield, Briefcase } from 'lucide-react';
import { supabase } from '../supabaseClient';

interface SignupProps {
  onBack: () => void;
  onSuccess: (studentId: string) => void;
}

type ClassStandard = '10th' | 'diploma 1st year' | 'diploma' | 'intermediater' | 'b-tech' | 'degree';

export default function Signup({ onBack, onSuccess }: SignupProps) {
  const [step, setStep] = useState<'class_select' | 'form' | 'verification' | 'success'>('class_select');
  const [priorQual, setPriorQual] = useState<'intermediate' | 'diploma'>('intermediate');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [regCode, setRegCode] = useState('');
  const [isVerifyingCode, setIsVerifyingCode] = useState(false);
  const [codeError, setCodeError] = useState<string | null>(null);
  const [branches, setBranches] = useState<string[]>([]);
  const [registeredStudentTrustId, setRegisteredStudentTrustId] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    classStandard: '10th' as ClassStandard,
    fullName: '',
    fatherName: '',
    motherName: '',
    dob: '',
    gender: 'male',
    cast: '',
    mobileNumber: '',
    fatherMobile: '',
    motherMobile: '',
    email: '',
    address: '',
    trustBranch: '',
    fatherOccupation: '',
    motherOccupation: '',
    // SSC Details
    sscSchool: '',
    sscBoard: 'SSC',
    sscYear: new Date().getFullYear() - 3,
    sscPercentage: '',
    // Course Info
    courseType: 'diploma' as 'diploma' | 'btech' | 'intermediate' | 'degree',
    // Diploma specific
    collegeName: '',
    branch: '',
    yearOfJoining: '',
    pinNumber: '',
    diplomaPercentage: '',
    // B.Tech specific
    btechCollege: '',
    btechYear: '1st',
    btechBranch: '',
    btechPin: '',
  });

  const isSchoolStudent = ['10th'].includes(formData.classStandard);

  useEffect(() => {
    fetchBranches();
  }, []);

  const fetchBranches = async () => {
    try {
      const response = await fetch('/api/branches');
      const data = await response.json();
      if (data.success && data.branches) {
        const branchNames = data.branches.map((b: any) => b.name);
        setBranches(branchNames);
        if (branchNames.length > 0) {
          setFormData(prev => ({ ...prev, trustBranch: branchNames[0] }));
        }
      }
    } catch (error) {
      console.error('Failed to fetch branches:', error);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleClassSelection = (selectedClass: ClassStandard) => {
    let courseTypeVal: 'diploma' | 'btech' | 'intermediate' | 'degree' = 'diploma';
    if (selectedClass === 'b-tech') {
      courseTypeVal = 'btech';
    } else if (selectedClass === 'intermediater') {
      courseTypeVal = 'intermediate';
    } else if (selectedClass === 'degree') {
      courseTypeVal = 'degree';
    }

    setFormData(prev => ({
      ...prev,
      classStandard: selectedClass,
      courseType: courseTypeVal
    }));
    setStep('form');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const mobileRegex = /^[6-9]\d{9}$/;

    if (!formData.cast) {
      alert('Please select your caste / category from the dropdown.');
      return;
    }

    // Father and Mother mobiles are required for all students (including school)
    if (!mobileRegex.test(formData.fatherMobile)) {
      alert("Please enter a valid 10-digit Indian father's mobile number.");
      return;
    }

    if (!mobileRegex.test(formData.motherMobile)) {
      alert("Please enter a valid 10-digit Indian mother's mobile number.");
      return;
    }

    // Student mobile and email are only optional for 10th (isSchoolStudent)
    if (!isSchoolStudent) {
      if (!mobileRegex.test(formData.mobileNumber)) {
        alert('Please enter a valid 10-digit Indian mobile number.');
        return;
      }

      if (!formData.email) {
        alert('Email Address is required for college/higher education students.');
        return;
      }
    } else {
      // School student: validation for optional student mobile number
      if (formData.mobileNumber) {
        if (!mobileRegex.test(formData.mobileNumber)) {
          alert('Please enter a valid 10-digit Indian mobile number or leave it blank.');
          return;
        }
      }
    }

    // Check email uniqueness if email is provided
    if (formData.email) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(formData.email)) {
        alert('Please enter a valid email address.');
        return;
      }

      try {
        const { data } = await supabase
          .from('students')
          .select('id')
          .eq('email', formData.email)
          .maybeSingle();
        
        if (data) {
          alert('A student with this email already registered.');
          return;
        }
      } catch (err) {
        console.error('Check student error:', err);
      }
    }

    setStep('verification');
  };

  const handleVerifyCode = async () => {
    if (regCode.length !== 6) {
      setCodeError('Please enter a 6-digit code');
      return;
    }

    setIsVerifyingCode(true);
    setCodeError(null);

    try {
      // First verify the Chairman signup code
      const response = await fetch('/api/verify-signup-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: formData.email || 'SCHOOL_STUDENT', code: regCode }),
      });

      const data = await response.json();
      if (!response.ok) {
        setCodeError(data.error || 'Invalid registration code. Please contact the Chairman.');
        return;
      }

      // If valid, complete registration on backend
      await completeRegistration();
    } catch (error: any) {
      console.error('Code verification error:', error);
      setCodeError(error.message || 'Verification failed');
    } finally {
      setIsVerifyingCode(false);
    }
  };

  const completeRegistration = async () => {
    setIsSubmitting(true);
    try {
      const response = await fetch('/api/register-student', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          formData: {
            ...formData,
            universityName: priorQual
          } 
        }),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Registration failed');

      if (isSchoolStudent) {
        setRegisteredStudentTrustId(data.trustId);
        setStep('success');
      } else {
        onSuccess(data.userId);
      }
    } catch (error: any) {
      console.error('Signup error:', error);
      alert('Error during signup: ' + error.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (step === 'class_select') {
    const classesList: { value: ClassStandard; label: string; desc: string }[] = [
      { value: '10th', label: '10th Class', desc: 'SSC / High School Leaving Standard' },
      { value: 'intermediater', label: 'Intermediate', desc: 'Junior College (10+2 Standard)' },
      { value: 'diploma', label: 'Diploma', desc: 'Polytechnic Technical / Engineering Course' },
      { value: 'b-tech', label: 'B.Tech', desc: 'Undergraduate Technical / Engineering Degree' },
      { value: 'degree', label: 'Degree', desc: 'B.Sc / B.Com / B.A Undergraduate Degree' },
    ];

    return (
      <div className="min-h-screen bg-[#F8FAFC] py-12 px-6 lg:px-8 flex items-center justify-center">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-3xl shadow-xl border border-slate-100 overflow-hidden w-full max-w-2xl"
          id="class-selector-card"
        >
          <div className="bg-slate-900 p-8 text-white relative">
            <button 
              onClick={onBack}
              className="absolute left-6 top-6 text-slate-400 hover:text-white transition-colors"
              id="back-button-class"
            >
              <ArrowLeft className="w-6 h-6" />
            </button>
            <div className="w-16 h-16 bg-emerald-500/10 rounded-2xl flex items-center justify-center mb-6 mt-4">
              <GraduationCap className="w-8 h-8 text-emerald-400" />
            </div>
            <h2 className="text-2xl font-bold mb-2">Student Registration</h2>
            <p className="text-slate-400">First, please select your current Class/Standard of study:</p>
          </div>

          <div className="p-8 space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {classesList.map((cls) => (
                <button
                  key={cls.value}
                  id={`class-opt-${cls.value}`}
                  onClick={() => handleClassSelection(cls.value)}
                  className="p-5 text-left border-2 border-slate-100 rounded-2xl hover:border-emerald-500 hover:bg-emerald-50/20 transition-all group flex flex-col justify-start"
                >
                  <span className="text-base font-bold text-slate-900 group-hover:text-emerald-700 transition-colors">
                    {cls.label}
                  </span>
                  <span className="text-xs text-slate-400 mt-1">
                    {cls.desc}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </motion.div>
      </div>
    );
  }

  if (step === 'verification') {
    return (
      <div className="min-h-screen bg-[#F8FAFC] py-12 px-6 lg:px-8 flex items-center justify-center">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-3xl shadow-xl border border-slate-100 overflow-hidden w-full max-w-md"
          id="verification-card"
        >
          <div className="bg-slate-900 p-8 text-white relative">
            <button 
              onClick={() => setStep('form')}
              className="absolute left-6 top-6 text-slate-400 hover:text-white transition-colors"
              id="verify-back"
            >
              <ArrowLeft className="w-6 h-6" />
            </button>
            <div className="w-16 h-16 bg-emerald-500/20 rounded-2xl flex items-center justify-center mb-6 mt-4">
              <Lock className="w-8 h-8 text-emerald-400" />
            </div>
            <h2 className="text-2xl font-bold mb-2">Registration Code</h2>
            <p className="text-slate-400">Please enter the 6-digit code provided by the Chairman to complete your registration.</p>
          </div>

          <div className="p-8 space-y-6">
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">6-Digit Code</label>
              <input 
                type="text"
                maxLength={6}
                value={regCode}
                onChange={(e) => setRegCode(e.target.value.replace(/\D/g, ''))}
                placeholder="000000"
                className="w-full text-center text-3xl font-bold tracking-[0.5em] py-4 rounded-2xl border-2 border-slate-100 bg-slate-50 focus:bg-white focus:border-emerald-500 outline-none transition-all"
                id="otp-code-input"
              />
            </div>

            {codeError && (
              <div className="flex items-center gap-2 text-red-600 bg-red-50 p-4 rounded-xl text-sm" id="otp-error">
                <AlertCircle className="w-5 h-5 shrink-0" />
                <p>{codeError}</p>
              </div>
            )}

            <div className="space-y-3">
              <button 
                onClick={handleVerifyCode}
                disabled={isVerifyingCode || isSubmitting}
                className="w-full py-4 bg-slate-900 text-white font-bold rounded-xl hover:bg-slate-800 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                id="verify-code-btn"
              >
                {isVerifyingCode || isSubmitting ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <>
                    <CheckCircle2 className="w-5 h-5" />
                    <span>Verify & Register</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    );
  }

  if (step === 'success') {
    return (
      <div className="min-h-screen bg-[#F8FAFC] py-12 px-6 lg:px-8 flex items-center justify-center">
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-white rounded-3xl shadow-xl border border-slate-100 overflow-hidden w-full max-w-md text-center p-8 space-y-6"
          id="school-success-card"
        >
          <div className="w-20 h-20 bg-emerald-100 rounded-full flex items-center justify-center mx-auto text-emerald-600 shadow-inner">
            <Sparkles className="w-10 h-10" />
          </div>
          <div className="space-y-2">
            <h2 className="text-2xl font-black text-slate-800">Registration Success!</h2>
            <p className="text-slate-500 text-sm">Welcome to the Potukuchi Somasundara Welfare Trust.</p>
          </div>

          {registeredStudentTrustId ? (
            <div className="bg-emerald-50 border border-emerald-100 rounded-2xl p-6 space-y-2 text-center shadow-sm">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-800 block">Your Student ID</span>
              <span className="text-3xl font-black tracking-widest text-emerald-950 block">{registeredStudentTrustId}</span>
            </div>
          ) : (
            <div className="bg-amber-50 border border-amber-100 rounded-2xl p-6 space-y-2 text-center shadow-sm">
              <span className="text-xs font-bold uppercase tracking-wider text-amber-800 block">Student ID Status</span>
              <span className="text-lg font-bold text-amber-950 block">No Student ID needed for 10th Class</span>
            </div>
          )}

          <div className="border border-slate-100 rounded-2xl p-5 bg-slate-50/50 text-left text-xs space-y-3 text-slate-500">
            <div className="flex gap-2">
              <Shield className="w-4 h-4 text-slate-400 shrink-0" />
              <p>Since you registered for <strong>{formData.classStandard} Class</strong>, no email address, account password, or Face Capture biometric registration is required.</p>
            </div>
            {registeredStudentTrustId && (
              <p className="font-semibold text-slate-700 text-center">Please save this Student ID card/ID number for future identification.</p>
            )}
          </div>

          <button
            onClick={onBack}
            className="w-full py-4 bg-slate-900 border border-slate-900 text-white font-bold rounded-xl hover:bg-slate-800 transition-all flex items-center justify-center gap-2"
            id="success-done-btn"
          >
            <span>Go to Home Page</span>
          </button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] py-12 px-6 lg:px-8">
      <div className="max-w-3xl mx-auto">
        <button 
          onClick={() => setStep('class_select')}
          className="flex items-center gap-2 text-slate-500 hover:text-slate-900 font-bold mb-8 transition-colors"
          id="back-to-classes-btn"
        >
          <ArrowLeft className="w-5 h-5" />
          <span>Back to Class Selection ({formData.classStandard})</span>
        </button>

        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-3xl shadow-xl border border-slate-100 overflow-hidden"
          id="student-registration-form-card"
        >
          <div className="bg-slate-900 p-8 text-white flex justify-between items-center">
            <div>
              <h1 className="text-2xl font-bold mb-2">Student Registration</h1>
              <p className="text-slate-400 text-sm">Please fill your details. Grade level: <strong>{formData.classStandard.toUpperCase()}</strong></p>
            </div>
            <div className="bg-emerald-500 px-4 py-2 rounded-xl text-xs font-black uppercase text-emerald-950">
              {formData.classStandard}
            </div>
          </div>

          <form onSubmit={handleSubmit} className="p-8 space-y-10">
            {/* Personal Details Section */}
            <section className="space-y-6">
              <h2 className="text-lg font-bold text-slate-900 pb-2 border-b border-slate-100 flex items-center gap-2" id="pers-details-title">
                <User className="w-5 h-5 text-blue-500" />
                Personal Details
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="md:col-span-2">
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Full Name</label>
                  <div className="relative">
                    <User className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                    <input 
                      required
                      type="text" 
                      name="fullName"
                      value={formData.fullName}
                      onChange={handleInputChange}
                      placeholder="Enter student's full name"
                      className="w-full pl-12 pr-4 py-3 rounded-xl border border-slate-100 bg-slate-50 focus:bg-white focus:border-slate-300 outline-none transition-all"
                      id="input-fullName"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Date of Birth</label>
                  <div className="relative">
                    <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                    <input 
                      required
                      type="date" 
                      name="dob"
                      value={formData.dob}
                      onChange={handleInputChange}
                      className="w-full pl-12 pr-4 py-3 rounded-xl border border-slate-100 bg-slate-50 focus:bg-white focus:border-slate-300 outline-none transition-all"
                      id="input-dob"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Gender</label>
                  <div className="relative">
                    <User className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                    <select 
                      name="gender"
                      value={formData.gender}
                      onChange={handleInputChange}
                      className="w-full pl-12 pr-4 py-3 rounded-xl border border-slate-100 bg-slate-50 focus:bg-white focus:border-slate-300 outline-none transition-all appearance-none"
                      id="select-gender"
                    >
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Father's Name</label>
                  <div className="relative">
                    <User className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                    <input 
                      required
                      type="text" 
                      name="fatherName"
                      value={formData.fatherName}
                      onChange={handleInputChange}
                      placeholder="Father's Name"
                      className="w-full pl-12 pr-4 py-3 rounded-xl border border-slate-100 bg-slate-50 focus:bg-white focus:border-slate-300 outline-none transition-all"
                      id="input-fatherName"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Mother's Name</label>
                  <div className="relative">
                    <User className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                    <input 
                      required
                      type="text" 
                      name="motherName"
                      value={formData.motherName}
                      onChange={handleInputChange}
                      placeholder="Mother's Name"
                      className="w-full pl-12 pr-4 py-3 rounded-xl border border-slate-100 bg-slate-50 focus:bg-white focus:border-slate-300 outline-none transition-all"
                      id="input-motherName"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Father's Mobile Number</label>
                  <div className="relative">
                    <Phone className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                    <input 
                      required
                      type="tel" 
                      name="fatherMobile"
                      maxLength={10}
                      value={formData.fatherMobile}
                      onChange={handleInputChange}
                      placeholder="Father's Mobile"
                      className="w-full pl-12 pr-4 py-3 rounded-xl border border-slate-100 bg-slate-50 focus:bg-white focus:border-slate-300 outline-none transition-all"
                      id="input-fatherMobile"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Mother's Mobile Number</label>
                  <div className="relative">
                    <Phone className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                    <input 
                      required
                      type="tel" 
                      name="motherMobile"
                      maxLength={10}
                      value={formData.motherMobile}
                      onChange={handleInputChange}
                      placeholder="Mother's Mobile"
                      className="w-full pl-12 pr-4 py-3 rounded-xl border border-slate-100 bg-slate-50 focus:bg-white focus:border-slate-300 outline-none transition-all"
                      id="input-motherMobile"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Father's Occupation</label>
                  <div className="relative">
                    <Briefcase className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                    <input 
                      required
                      type="text" 
                      name="fatherOccupation"
                      value={formData.fatherOccupation}
                      onChange={handleInputChange}
                      placeholder="Father's Occupation"
                      className="w-full pl-12 pr-4 py-3 rounded-xl border border-slate-100 bg-slate-50 focus:bg-white focus:border-slate-300 outline-none transition-all"
                      id="input-fatherOccupation"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Mother's Occupation</label>
                  <div className="relative">
                    <Briefcase className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                    <input 
                      required
                      type="text" 
                      name="motherOccupation"
                      value={formData.motherOccupation}
                      onChange={handleInputChange}
                      placeholder="Mother's Occupation"
                      className="w-full pl-12 pr-4 py-3 rounded-xl border border-slate-100 bg-slate-50 focus:bg-white focus:border-slate-300 outline-none transition-all"
                      id="input-motherOccupation"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                    {isSchoolStudent ? "Student Mobile Number (Optional)" : "Student Mobile Number"}
                  </label>
                  <div className="relative">
                    <Phone className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                    <input 
                      required={!isSchoolStudent}
                      type="tel" 
                      name="mobileNumber"
                      maxLength={10}
                      value={formData.mobileNumber}
                      onChange={handleInputChange}
                      placeholder="Enter student's mobile"
                      className="w-full pl-12 pr-4 py-3 rounded-xl border border-slate-100 bg-slate-50 focus:bg-white focus:border-slate-300 outline-none transition-all"
                      id="input-mobileNumber"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                    {isSchoolStudent ? "Student Email Address (Optional)" : "Student Email Address"}
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                    <input 
                      required={!isSchoolStudent}
                      type="email" 
                      name="email"
                      value={formData.email}
                      onChange={handleInputChange}
                      placeholder="Enter email address"
                      className="w-full pl-12 pr-4 py-3 rounded-xl border border-slate-100 bg-slate-50 focus:bg-white focus:border-slate-300 outline-none transition-all"
                      id="input-email"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">PSS Trust Branch</label>
                  <div className="relative">
                    <Building2 className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                    <select 
                      name="trustBranch"
                      value={formData.trustBranch}
                      onChange={handleInputChange}
                      className="w-full pl-12 pr-4 py-3 rounded-xl border border-slate-100 bg-slate-50 focus:bg-white focus:border-slate-300 outline-none transition-all appearance-none"
                      id="select-trustBranch"
                    >
                      {branches.map(b => (
                        <option key={b} value={b}>{b}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Caste / Category</label>
                  <div className="relative">
                    <svg className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 pointer-events-none" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
                    </svg>
                    <select 
                      required
                      name="cast"
                      value={formData.cast}
                      onChange={handleInputChange}
                      className="w-full pl-12 pr-4 py-3 rounded-xl border border-slate-100 bg-slate-50 focus:bg-white focus:border-slate-300 outline-none transition-all appearance-none font-medium text-slate-800"
                      id="select-cast"
                    >
                      <option value="">Select Caste / Category</option>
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
                </div>

                <div className="md:col-span-2">
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Residential Address</label>
                  <div className="relative">
                    <MapPin className="absolute left-4 top-5 w-5 h-5 text-slate-400" />
                    <textarea 
                      required
                      rows={3}
                      name="address"
                      value={formData.address}
                      onChange={handleInputChange}
                      placeholder="Enter detailed residential address"
                      className="w-full pl-12 pr-4 py-3 rounded-xl border border-slate-100 bg-slate-50 focus:bg-white focus:border-slate-300 outline-none transition-all resize-none"
                      id="input-address"
                    />
                  </div>
                </div>
              </div>
            </section>

            {/* Render Academic Sections for school students and college/higher students */}
            {isSchoolStudent && (
              <section className="space-y-6" id="school-academic-details">
                <h2 className="text-lg font-bold text-slate-900 pb-2 border-b border-slate-100 flex items-center gap-2">
                  <GraduationCap className="w-5 h-5 text-emerald-500" />
                  Academic Details
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="md:col-span-2">
                    <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">School Name</label>
                    <div className="relative">
                      <School className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                      <input 
                        required
                        type="text" 
                        name="sscSchool"
                        value={formData.sscSchool}
                        onChange={handleInputChange}
                        placeholder="Enter your school name"
                        className="w-full pl-12 pr-4 py-3 rounded-xl border border-slate-100 bg-slate-50 focus:bg-white focus:border-slate-300 outline-none transition-all"
                        id="input-schoolName"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">School Board</label>
                    <div className="relative">
                      <Building2 className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                      <select 
                        name="sscBoard"
                        value={formData.sscBoard}
                        onChange={handleInputChange}
                        className="w-full pl-12 pr-4 py-3 rounded-xl border border-slate-100 bg-slate-50 focus:bg-white focus:border-slate-300 outline-none transition-all appearance-none"
                        id="select-schoolBoard"
                      >
                        <option value="SSC">State Board (SSC)</option>
                        <option value="CBSE">CBSE</option>
                        <option value="ICSE">ICSE</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>
                  </div>
                </div>
              </section>
            )}

            {!isSchoolStudent && (
              <>
                {/* SSC Details Section */}
                <section className="space-y-6">
                  <h2 className="text-lg font-bold text-slate-900 pb-2 border-b border-slate-100 flex items-center gap-2" id="ssc-details-header">
                    <GraduationCap className="w-5 h-5 text-emerald-500" />
                    SSC (10th) Details
                  </h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="md:col-span-2">
                      <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">SSC School Name</label>
                      <div className="relative">
                        <School className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                        <input 
                          required
                          type="text" 
                          name="sscSchool"
                          value={formData.sscSchool}
                          onChange={handleInputChange}
                          placeholder="SSC school name"
                          className="w-full pl-12 pr-4 py-3 rounded-xl border border-slate-100 bg-slate-50 focus:bg-white focus:border-slate-300 outline-none transition-all"
                          id="input-sscSchool"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">SSC Board</label>
                      <div className="relative">
                        <Building2 className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                        <select 
                          name="sscBoard"
                          value={formData.sscBoard}
                          onChange={handleInputChange}
                          className="w-full pl-12 pr-4 py-3 rounded-xl border border-slate-100 bg-slate-50 focus:bg-white focus:border-slate-300 outline-none transition-all appearance-none"
                          id="select-sscBoard"
                        >
                          <option value="SSC">State Board (SSC)</option>
                          <option value="CBSE">CBSE</option>
                          <option value="ICSE">ICSE</option>
                          <option value="Other">Other</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">SSC Year of Passing</label>
                      <div className="relative">
                        <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                        <input 
                          required
                          type="number" 
                          name="sscYear"
                          value={formData.sscYear}
                          onChange={handleInputChange}
                          className="w-full pl-12 pr-4 py-3 rounded-xl border border-slate-100 bg-slate-50 focus:bg-white focus:border-slate-300 outline-none transition-all"
                          id="input-sscYear"
                        />
                      </div>
                    </div>

                    <div className="md:col-span-2">
                      <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">SSC Percentage/GPA</label>
                      <div className="relative">
                        <Percent className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                        <input 
                          required
                          type="number" 
                          step="0.01"
                          name="sscPercentage"
                          value={formData.sscPercentage}
                          onChange={handleInputChange}
                          placeholder="e.g., 90.5"
                          className="w-full pl-12 pr-4 py-3 rounded-xl border border-slate-100 bg-slate-50 focus:bg-white focus:border-slate-300 outline-none transition-all"
                          id="input-sscPercentage"
                        />
                      </div>
                    </div>
                  </div>
                </section>

                {/* Higher Academic Course Section */}
                <section className="space-y-6">
                  <h2 className="text-lg font-bold text-slate-900 pb-2 border-b border-slate-100 flex items-center gap-2" id="academic-details-header">
                    <GraduationCap className="w-5 h-5 text-purple-500" />
                    Academic Course Details ({formData.classStandard.toUpperCase()})
                  </h2>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Render fields according to specific high education types */}
                    {(formData.classStandard === 'diploma 1st year' || formData.classStandard === 'diploma') ? (
                      <>
                        <div className="md:col-span-2">
                          <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Diploma College Name</label>
                          <div className="relative">
                            <School className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                            <input 
                              required
                              type="text" 
                              name="collegeName"
                              value={formData.collegeName}
                              onChange={handleInputChange}
                              placeholder="Diploma college name"
                              className="w-full pl-12 pr-4 py-3 rounded-xl border border-slate-100 bg-slate-50 focus:bg-white focus:border-slate-300 outline-none transition-all"
                              id="dip-collegeName"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Diploma Branch</label>
                          <div className="relative">
                            <School className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                            <input 
                              required
                              type="text" 
                              name="branch"
                              value={formData.branch}
                              onChange={handleInputChange}
                              placeholder="e.g., DECE, DCME"
                              className="w-full pl-12 pr-4 py-3 rounded-xl border border-slate-100 bg-slate-50 focus:bg-white focus:border-slate-300 outline-none transition-all"
                              id="dip-branch"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Year of Admission</label>
                          <div className="relative">
                            <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                            <input 
                              required
                              type="number" 
                              name="yearOfJoining"
                              value={formData.yearOfJoining}
                              onChange={handleInputChange}
                              className="w-full pl-12 pr-4 py-3 rounded-xl border border-slate-100 bg-slate-50 focus:bg-white focus:border-slate-300 outline-none transition-all"
                              id="dip-yearOfJoining"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Current Year of Study</label>
                          <div className="relative">
                            <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                            <select 
                              name="btechYear"
                              value={formData.btechYear}
                              onChange={handleInputChange}
                              className="w-full pl-12 pr-4 py-3 rounded-xl border border-slate-100 bg-slate-50 focus:bg-white focus:border-slate-300 outline-none transition-all appearance-none text-slate-800 font-medium"
                              id="dip-year-of-study"
                            >
                              <option value="1st">1st Year</option>
                              <option value="2nd">2nd Year</option>
                              <option value="3rd">3rd Year</option>
                            </select>
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">PIN / Roll Number</label>
                          <div className="relative">
                            <Hash className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                            <input 
                              required
                              type="text" 
                              name="pinNumber"
                              value={formData.pinNumber}
                              onChange={handleInputChange}
                              placeholder="Enter PIN number"
                              className="w-full pl-12 pr-4 py-3 rounded-xl border border-slate-100 bg-slate-50 focus:bg-white focus:border-slate-300 outline-none transition-all"
                              id="dip-pinNumber"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Current CGPA / Percentage</label>
                          <div className="relative">
                            <Percent className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                            <input 
                              required
                              type="number" 
                              step="0.01"
                              name="diplomaPercentage"
                              value={formData.diplomaPercentage}
                              onChange={handleInputChange}
                              placeholder="e.g., 82.5"
                              className="w-full pl-12 pr-4 py-3 rounded-xl border border-slate-100 bg-slate-50 focus:bg-white focus:border-slate-300 outline-none transition-all"
                              id="dip-percentage"
                            />
                          </div>
                        </div>
                      </>
                    ) : (formData.classStandard === 'b-tech' || formData.classStandard === 'degree') ? (
                      <>
                        {/* Prior Academic Qualification details (Diploma / Intermediate) */}
                        <div className="md:col-span-2 border-l-4 border-amber-500 bg-amber-50/40 p-5 rounded-2xl space-y-4 mb-2">
                          <div>
                            <h3 className="text-sm font-bold text-slate-700 uppercase tracking-wider mb-2">
                              1. PRIOR COLLEGE QUALIFICATION (INTERMEDIATE OR DIPLOMA)
                            </h3>
                            <p className="text-xs text-slate-500 mb-4">Please select whether you completed Intermediate or Diploma before entering your current course.</p>
                          </div>
                          
                          <div className="flex gap-4 mb-4">
                            <button
                              type="button"
                              onClick={() => setPriorQual('intermediate')}
                              className={`flex-1 py-3 px-4 rounded-xl font-bold transition-all border-2 ${
                                priorQual === 'intermediate'
                                  ? 'bg-amber-100/50 border-amber-500 text-amber-900 shadow-sm'
                                  : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                              }`}
                              id="btn-prior-intermediate"
                            >
                              Intermediate (10+2)
                            </button>
                            <button
                              type="button"
                              onClick={() => setPriorQual('diploma')}
                              className={`flex-1 py-3 px-4 rounded-xl font-bold transition-all border-2 ${
                                priorQual === 'diploma'
                                  ? 'bg-amber-100/50 border-amber-500 text-amber-900 shadow-sm'
                                  : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                              }`}
                              id="btn-prior-diploma"
                            >
                              Diploma (Polytechnic)
                            </button>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                            <div className="md:col-span-2">
                              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                                {priorQual === 'intermediate' ? 'Intermediate' : 'Diploma'} College Name
                              </label>
                              <div className="relative">
                                <School className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                                <input 
                                  required
                                  type="text" 
                                  name="collegeName"
                                  value={formData.collegeName}
                                  onChange={handleInputChange}
                                  placeholder={`Enter your ${priorQual === 'intermediate' ? 'Intermediate' : 'Diploma'} college name`}
                                  className="w-full pl-12 pr-4 py-3 rounded-xl border border-slate-100 bg-white focus:bg-white focus:border-amber-400 outline-none transition-all"
                                  id="input-prior-collegeName"
                                />
                              </div>
                            </div>

                            <div>
                              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                                {priorQual === 'intermediate' ? 'Group / Specialization' : 'Diploma Branch'}
                              </label>
                              <div className="relative">
                                <School className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                                <input 
                                  required
                                  type="text" 
                                  name="branch"
                                  value={formData.branch}
                                  onChange={handleInputChange}
                                  placeholder={priorQual === 'intermediate' ? 'e.g., MPC, BIPC, CEC' : 'e.g., DECE, DCME, DME'}
                                  className="w-full pl-12 pr-4 py-3 rounded-xl border border-slate-100 bg-white focus:bg-white focus:border-amber-400 outline-none transition-all"
                                  id="input-prior-branch"
                                />
                              </div>
                            </div>

                            <div>
                              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                                Year of Joining {priorQual === 'intermediate' ? 'Intermediate' : 'Diploma'}
                              </label>
                              <div className="relative">
                                <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                                <input 
                                  required
                                  type="number" 
                                  name="yearOfJoining"
                                  value={formData.yearOfJoining}
                                  onChange={handleInputChange}
                                  placeholder="e.g., 2022"
                                  className="w-full pl-12 pr-4 py-3 rounded-xl border border-slate-100 bg-white focus:bg-white focus:border-amber-400 outline-none transition-all"
                                  id="input-prior-year"
                                />
                              </div>
                            </div>

                            <div>
                              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                                Roll Number / Registration PIN
                              </label>
                              <div className="relative">
                                <Hash className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                                <input 
                                  required
                                  type="text" 
                                  name="pinNumber"
                                  value={formData.pinNumber}
                                  onChange={handleInputChange}
                                  placeholder="Enter Roll Number / PIN"
                                  className="w-full pl-12 pr-4 py-3 rounded-xl border border-slate-100 bg-white focus:bg-white focus:border-amber-400 outline-none transition-all"
                                  id="input-prior-pinNumber"
                                />
                              </div>
                            </div>

                            <div>
                              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                                Aggregate Percentage / CGPA
                              </label>
                              <div className="relative">
                                <Percent className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                                <input 
                                  required
                                  type="number" 
                                  step="0.01"
                                  name="diplomaPercentage"
                                  value={formData.diplomaPercentage}
                                  onChange={handleInputChange}
                                  placeholder="e.g., 85.5"
                                  className="w-full pl-12 pr-4 py-3 rounded-xl border border-slate-100 bg-white focus:bg-white focus:border-amber-400 outline-none transition-all"
                                  id="input-prior-percentage"
                                />
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Current Course undergraduate information (B-Tech / Degree) */}
                        <div className="md:col-span-2 border-l-4 border-purple-500 bg-purple-50/40 p-5 rounded-2xl space-y-4">
                          <div>
                            <h3 className="text-sm font-bold text-slate-700 uppercase tracking-wider">
                              2. CURRENT COURSE DETAILS ({formData.classStandard.toUpperCase()})
                            </h3>
                            <p className="text-xs text-slate-500">Please enter the details of the {formData.classStandard === 'b-tech' ? 'B.Tech' : 'Degree'} program you are presently enrolled in.</p>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="md:col-span-2">
                              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                                {formData.classStandard === 'b-tech' ? 'B.Tech' : 'Degree'} College Name
                              </label>
                              <div className="relative">
                                <School className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                                <input 
                                  required
                                  type="text" 
                                  name="btechCollege"
                                  value={formData.btechCollege}
                                  onChange={handleInputChange}
                                  placeholder={`Enter your current ${formData.classStandard === 'b-tech' ? 'B.Tech' : 'Degree'} college name`}
                                  className="w-full pl-12 pr-4 py-3 rounded-xl border border-slate-100 bg-white focus:bg-white focus:border-purple-400 outline-none transition-all"
                                  id="btech-collegeName"
                                />
                              </div>
                            </div>

                            <div>
                              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                                Current Year of Study
                              </label>
                              <div className="relative">
                                <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                                <select 
                                  name="btechYear"
                                  value={formData.btechYear}
                                  onChange={handleInputChange}
                                  className="w-full pl-12 pr-4 py-3 rounded-xl border border-slate-100 bg-white focus:bg-white focus:border-purple-400 outline-none transition-all appearance-none text-slate-800 font-medium"
                                  id="select-btechYear"
                                >
                                  <option value="1st">1st Year</option>
                                  <option value="2nd">2nd Year</option>
                                  <option value="3rd">3rd Year</option>
                                  {(formData.classStandard === 'b-tech' || formData.classStandard === 'degree') && <option value="4th">4th Year</option>}
                                </select>
                              </div>
                            </div>

                            <div>
                              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                                Branch / Specialized Major
                              </label>
                              <div className="relative">
                                <School className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                                <input 
                                  required
                                  type="text" 
                                  name="btechBranch"
                                  value={formData.btechBranch}
                                  onChange={handleInputChange}
                                  placeholder={formData.classStandard === 'b-tech' ? 'e.g., CSE, ECE, ME' : 'e.g., B.Sc Computer Science, B.Com, B.A'}
                                  className="w-full pl-12 pr-4 py-3 rounded-xl border border-slate-100 bg-white focus:bg-white focus:border-purple-400 outline-none transition-all"
                                  id="btech-branch"
                                />
                              </div>
                            </div>

                            <div>
                              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                                College Roll Number / PIN
                              </label>
                              <div className="relative">
                                <Hash className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                                <input 
                                  required
                                  type="text" 
                                  name="btechPin"
                                  value={formData.btechPin}
                                  onChange={handleInputChange}
                                  placeholder="Enter college roll number / PIN"
                                  className="w-full pl-12 pr-4 py-3 rounded-xl border border-slate-100 bg-white focus:bg-white focus:border-purple-400 outline-none transition-all"
                                  id="btech-pin"
                                />
                              </div>
                            </div>
                          </div>
                        </div>
                      </>
                    ) : (
                      // Intermediate or Diploma (Direct/Alone selection)
                      <>
                        <div className="md:col-span-2">
                          <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">College / Institution Name</label>
                          <div className="relative">
                            <School className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                            <input 
                              required
                              type="text" 
                              name="collegeName"
                              value={formData.collegeName}
                              onChange={handleInputChange}
                              placeholder="Enter college name"
                              className="w-full pl-12 pr-4 py-3 rounded-xl border border-slate-100 bg-slate-50 focus:bg-white focus:border-slate-300 outline-none transition-all"
                              id="gen-college"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Branch / Major / Group</label>
                          <div className="relative">
                            <School className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                            <input 
                              required
                              type="text" 
                              name="branch"
                              value={formData.branch}
                              onChange={handleInputChange}
                              placeholder="e.g., MPC, B.Sc Chemistry, CEC"
                              className="w-full pl-12 pr-4 py-3 rounded-xl border border-slate-100 bg-slate-50 focus:bg-white focus:border-slate-300 outline-none transition-all"
                              id="gen-branch"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Year of Admission</label>
                          <div className="relative">
                            <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                            <input 
                              required
                              type="number" 
                              name="yearOfJoining"
                              value={formData.yearOfJoining}
                              onChange={handleInputChange}
                              className="w-full pl-12 pr-4 py-3 rounded-xl border border-slate-100 bg-slate-50 focus:bg-white focus:border-slate-300 outline-none transition-all"
                              id="gen-year-joining"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Current Year of Study</label>
                          <div className="relative">
                            <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                            <select 
                              name="btechYear"
                              value={formData.btechYear}
                              onChange={handleInputChange}
                              className="w-full pl-12 pr-4 py-3 rounded-xl border border-slate-100 bg-slate-50 focus:bg-white focus:border-slate-300 outline-none transition-all appearance-none text-slate-800 font-medium"
                              id="gen-year-of-study"
                            >
                              <option value="1st">1st Year</option>
                              <option value="2nd">2nd Year</option>
                              {(formData.classStandard as string) === 'diploma' && <option value="3rd">3rd Year</option>}
                            </select>
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Roll Number / PIN</label>
                          <div className="relative">
                            <Hash className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                            <input 
                              required
                              type="text" 
                              name="pinNumber"
                              value={formData.pinNumber}
                              onChange={handleInputChange}
                              placeholder="Enter Pin or Roll Number"
                              className="w-full pl-12 pr-4 py-3 rounded-xl border border-slate-100 bg-slate-50 focus:bg-white focus:border-slate-300 outline-none transition-all"
                              id="gen-pin"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Current/Previous Year Aggregate (%)</label>
                          <div className="relative">
                            <Percent className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                            <input 
                              required
                              type="number" 
                              step="0.01"
                              name="diplomaPercentage"
                              value={formData.diplomaPercentage}
                              onChange={handleInputChange}
                              placeholder="Enter aggregation percentage"
                              className="w-full pl-12 pr-4 py-3 rounded-xl border border-slate-100 bg-slate-50 focus:bg-white focus:border-slate-300 outline-none transition-all"
                              id="gen-percentage"
                            />
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                </section>
              </>
            )}

            <button 
              type="submit"
              className="w-full py-4 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl transition-all flex items-center justify-center gap-2 text-base"
              id="submit-register-btn"
            >
              <span>Register & Continue to Verification</span>
            </button>
          </form>
        </motion.div>
      </div>
    </div>
  );
}
