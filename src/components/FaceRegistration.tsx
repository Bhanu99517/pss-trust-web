import { motion } from 'motion/react';
import { supabase } from '../supabaseClient';
import FaceCapture, { type CapturedFace } from './FaceCapture';
import { selectConsistentProbeDescriptor, serializeFaceDescriptor } from '../lib/faceModels';

interface FaceRegistrationProps {
  studentId: string;
  onSuccess?: () => void;
  onComplete?: () => void;
  title?: string;
  subtitle?: string;
  className?: string;
}

export default function FaceRegistration({
  studentId, onSuccess, onComplete,
  title = 'Face Registration',
  subtitle = 'Secure your account with face recognition',
  className = 'min-h-screen bg-[#F8FAFC] flex items-center justify-center p-6',
}: FaceRegistrationProps) {
  // Preserve the existing storage and registration contract. The browser
  // never receives any increased privileges; database policies remain decisive.
  async function saveFace({ samples, enrollmentPhoto }: CapturedFace, signal: AbortSignal) {
    if (!studentId || !enrollmentPhoto) throw new Error('Registration is unavailable. Please contact staff.');
    const selected = selectConsistentProbeDescriptor(samples);
    const descriptor = serializeFaceDescriptor(selected.descriptor);
    selected.descriptor.fill(0);
    try {
      signal.throwIfAborted();
      const fileName = `${studentId}_${Date.now()}.jpg`;
      const { error: uploadError } = await supabase.storage.from('faces')
        .upload(fileName, enrollmentPhoto, { contentType: 'image/jpeg', upsert: true });
      if (uploadError) throw new Error('Face photo could not be saved. Ask your branch staff to check registration access.');
      // The existing URL format is retained; it does not make a private bucket public.
      const { data: { publicUrl } } = supabase.storage.from('faces').getPublicUrl(fileName);
      signal.throwIfAborted();
      const { error: updateError } = await supabase.from('students')
        .update({ photo_url: publicUrl }).eq('id', studentId).select('id').single();
      if (updateError) throw new Error('Student registration could not be updated. Contact branch staff.');
      signal.throwIfAborted();
      const { error: descError } = await supabase.from('attendance_faces')
        .upsert({ student_id: studentId, face_descriptor: descriptor, image_url: publicUrl },
          { onConflict: 'student_id' }).select('student_id').single();
      if (descError) throw new Error('Face registration could not be saved. Contact branch staff.');
    } finally {
      descriptor.fill(0);
    }
  }
  return (
    <div className={className}>
      <motion.div initial={{opacity:0,scale:.96}} animate={{opacity:1,scale:1}}
        className="max-w-md w-full bg-white rounded-3xl shadow-2xl p-6 sm:p-8 text-center">
        <h2 className="text-2xl font-bold text-slate-900 mb-2">{title}</h2>
        <p className="text-slate-500 mb-6">{subtitle}</p>
        <p className="mb-4 text-xs text-slate-500">Your face template and registration photo are saved through the existing registration system. Proceed only with the student's informed consent and guardian permission where required.</p>
        <FaceCapture key={studentId} mode="enroll" onCaptured={saveFace} onComplete={() => { onSuccess?.(); onComplete?.(); }} />
      </motion.div>
    </div>
  );
}
