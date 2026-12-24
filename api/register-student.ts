import type { VercelRequest, VercelResponse } from '@vercel/node';
import nodemailer from 'nodemailer';
import { createClient } from '@supabase/supabase-js';
import crypto from 'crypto';

// Use SERVICE ROLE KEY — bypasses all rate limits
const supabase = createClient(
  process.env.VITE_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.gmail.com',
  port: parseInt(process.env.SMTP_PORT || '587'),
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const { formData } = req.body;
  if (!formData) return res.status(400).json({ error: 'formData is required' });

  try {
    const isSchoolStudent = ['8th', '9th', '10th'].includes(formData.classStandard);
    // 1. Generate unique UUID for student record (no auth user created)
    const userId = crypto.randomUUID();

    // 2. Generate Trust ID (Year-Branch-Serial) for college/higher secondary students
    const year = parseInt(formData.yearOfJoining?.toString()) || new Date().getFullYear();
    let generatedTrustId: string | null = null;
    if (formData.classStandard !== '10th') {
      const branch = formData.trustBranch;

      const { count } = await supabase
        .from('students')
        .select('*', { count: 'exact', head: true })
        .eq('trust_branch', branch)
        .eq('year_of_joining', year);

      const serial = ((count || 0) + 1).toString().padStart(3, '0');
      generatedTrustId = `${year}-${branch}-${serial}`;
    }

    // 3. Insert student record directly into database
    const studentData: any = {
      id: userId,
      full_name: formData.fullName,
      father_name: formData.fatherName,
      mother_name: formData.motherName,
      dob: formData.dob,
      gender: formData.gender,
      mobile_number: formData.mobileNumber || null,
      father_mobile: formData.fatherMobile || null,
      mother_mobile: formData.motherMobile || null,
      email: formData.email || null,
      address: formData.address,
      trust_branch: formData.trustBranch,
      trust_id: generatedTrustId,
      father_occupation: formData.fatherOccupation || null,
      mother_occupation: formData.motherOccupation || null,
      class_standard: formData.classStandard || null,
    };

    if (!isSchoolStudent) {
      studentData.ssc_school = formData.sscSchool;
      studentData.ssc_board = formData.sscBoard;
      studentData.ssc_year = formData.sscYear;
      studentData.ssc_percentage = parseFloat(formData.sscPercentage) || null;
      studentData.course_type = formData.courseType;
      studentData.college_name = formData.collegeName;
      studentData.branch = formData.branch;
      studentData.year_of_joining = formData.yearOfJoining;
      studentData.pin_number = formData.pinNumber;
      studentData.diploma_percentage = parseFloat(formData.diplomaPercentage) || null;
      studentData.btech_college = formData.btechCollege;
      studentData.btech_year = formData.btechYear;
      studentData.btech_branch = formData.btechBranch;
      studentData.btech_pin = formData.btechPin;
      studentData.university_name = formData.universityName || null;
    } else {
      studentData.ssc_school = formData.sscSchool;
      studentData.ssc_board = formData.sscBoard;
      studentData.year_of_joining = year;
    }

    const { error: dbError } = await supabase
      .from('students')
      .insert([studentData]);

    if (dbError) {
      throw new Error('Failed to save student profile: ' + dbError.message);
    }

    // 4. Send welcome email with Student ID (if email provided)
    if (formData.email) {
      try {
        await transporter.sendMail({
          from: `"PSS Trust" <${process.env.SMTP_USER}>`,
          to: formData.email,
          subject: 'Welcome to PSS Trust — Your Student Registration',
          html: `
            <div style="font-family:sans-serif;padding:20px;max-width:600px;margin:0 auto;border:1px solid #e2e8f0;border-radius:12px;">
              <div style="background:#0f172a;padding:24px;border-radius:8px 8px 0 0;text-align:center;">
                <h1 style="color:#ffffff;margin:0;font-size:22px;letter-spacing:0.5px;">PSS Trust Student Portal</h1>
                <p style="color:#94a3b8;margin:6px 0 0;font-size:13px;">Potukuchi Somasundara Social Welfare & Charitable Trust</p>
              </div>
              <div style="padding:32px 24px;">
                <p style="color:#1e293b;font-size:16px;margin-top:0;">Dear <strong>${formData.fullName}</strong>,</p>
                <p style="color:#475569;font-size:15px;line-height:1.6;">
                  Congratulations! Your registration with PSS Trust has been completed successfully.
                  ${generatedTrustId ? 'Please save your <strong>Student ID</strong> — you will need it for attendance, fee applications, and checking your status.' : 'Your registration details have been saved.'}
                </p>
                ${generatedTrustId ? `
                <div style="background:#f0fdf4;border:2px solid #86efac;border-radius:10px;padding:24px;text-align:center;margin:28px 0;">
                  <p style="color:#166534;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:1px;margin:0 0 8px;">Your Student ID</p>
                  <p style="color:#15803d;font-size:32px;font-weight:900;letter-spacing:4px;margin:0;">${generatedTrustId}</p>
                </div>
                ` : ''}
                <table style="width:100%;border-collapse:collapse;font-size:14px;color:#475569;margin-bottom:24px;">
                  <tr style="border-bottom:1px solid #f1f5f9;">
                    <td style="padding:10px 4px;font-weight:600;color:#1e293b;width:40%;">Trust Branch</td>
                    <td style="padding:10px 4px;">${formData.trustBranch}</td>
                  </tr>
                  ${formData.classStandard ? `
                  <tr style="border-bottom:1px solid #f1f5f9;">
                    <td style="padding:10px 4px;font-weight:600;color:#1e293b;">Class / Standard</td>
                    <td style="padding:10px 4px;">${formData.classStandard}</td>
                  </tr>
                  ` : ''}
                  ${formData.courseType ? `
                  <tr style="border-bottom:1px solid #f1f5f9;">
                    <td style="padding:10px 4px;font-weight:600;color:#1e293b;">Course Type</td>
                    <td style="padding:10px 4px;">${formData.courseType}</td>
                  </tr>
                  ` : ''}
                  <tr>
                    <td style="padding:10px 4px;font-weight:600;color:#1e293b;">Registered Email</td>
                    <td style="padding:10px 4px;">${formData.email}</td>
                  </tr>
                </table>
              </div>
              <div style="background:#f8fafc;padding:16px 24px;border-radius:0 0 8px 8px;border-top:1px solid #e2e8f0;text-align:center;">
                <p style="color:#94a3b8;font-size:12px;margin:0;">
                  © ${new Date().getFullYear()} Potukuchi Somasundara Social Welfare & Charitable Trust
                </p>
              </div>
            </div>
          `,
        });
      } catch (emailErr) {
        console.error('Email send error (non-blocking):', emailErr);
      }
    }

    return res.json({ success: true, userId, trustId: generatedTrustId });

  } catch (error: any) {
    console.error('Registration error:', error);
    return res.status(500).json({ error: error.message || 'Registration failed' });
  }
}
