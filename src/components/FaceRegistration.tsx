import { photoBase64 } from '../lib/faceCapture';
import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import FaceCapture, { type CapturedFace } from './FaceCapture';
import { serializeFaceDescriptor } from '../lib/faceModels';
import { portalAction } from '../lib/dashboardRead';

interface Props {
  studentId: string;
  studentName: string;
  onClose: () => void;
}

export default function FaceRegistration({ studentId, studentName, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [consent, setConsent] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const modal = dialog.current!;
    modal.showModal();
    return () => modal.close();
  }, []);

  async function saveFace({ samples, enrollmentPhoto }: CapturedFace, signal: AbortSignal) {
    signal.throwIfAborted();
    const photo = await photoBase64(enrollmentPhoto);
    signal.throwIfAborted();
    const descriptor = serializeFaceDescriptor(samples[0].descriptor);
    setSaving(true);
    try {
      await portalAction('recapture-face', { id: studentId, descriptor, photo, consent }, signal);
    } catch (error) {
      setSaving(false);
      throw error;
    } finally {
      descriptor.fill(0);
    }
  }

  return (
    <dialog ref={dialog} aria-labelledby="recapture-title"
      onCancel={event => { event.preventDefault(); if (!saving) { onClose(); } }}
      className="m-auto max-h-[92dvh] w-[94vw] max-w-md overflow-y-auto rounded-3xl bg-white p-6 shadow-xl backdrop:bg-slate-950/60">
      <div className="mb-3 flex items-center justify-between">
        <h2 id="recapture-title" className="text-xl font-bold">Recapture Face</h2>
        <button type="button" disabled={saving} aria-label="Close camera" onClick={onClose}><X /></button>
      </div>
      <p className="mb-4 text-sm">A clear scan will replace the saved photo and face template for <strong>{studentName}</strong>. Attendance access requires review.</p>
      <label className="mb-4 flex items-start gap-3 rounded-xl bg-slate-50 p-3 text-sm">
        <input type="checkbox" checked={consent} disabled={saving} className="mt-1"
          onChange={event => setConsent(event.target.checked)} />
        I verified the student and obtained consent, including guardian permission where required.
      </label>
      {consent && <FaceCapture mode="signup" onCaptured={saveFace} onComplete={onClose} />}
    </dialog>
  );
}
