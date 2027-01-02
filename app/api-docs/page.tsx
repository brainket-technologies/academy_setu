'use client'

import React, { useState, useEffect } from 'react'
import { Copy, Check, Play, Code2, Server, ArrowRight, CheckCircle2, Circle, StickyNote } from 'lucide-react'

interface ApiEndpointDoc {
  id: string
  title: string
  method: 'POST' | 'GET' | 'PUT' | 'PATCH' | 'DELETE'
  path: string
  description: string
  requestBody: string
  successResponse: string
  errorResponse: string
}

const API_ENDPOINTS: ApiEndpointDoc[] = [
  {
    id: 'teacher-login',
    title: 'Teacher Login (Email / Username & Password)',
    method: 'POST',
    path: '/api/teacher/auth/login',
    description:
      'Authenticates an active teacher using email or username and password. Sets the teacher_session cookie and returns a JWT token.',
    requestBody: JSON.stringify(
      {
        email: 'teacher@institute.com',
        password: 'your_password',
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        token: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
        teacher: {
          id: 'uuid-here',
          institutionId: 'inst-id',
          username: 'kamlesh.k',
          name: 'Kamlesh Kumar',
          email: 'teacher@institute.com',
          contact: '9876543210',
          assignedClasses: ['Class 10-A'],
          avatar: null,
        },
      },
      null,
      2
    ),
    errorResponse: JSON.stringify(
      {
        success: false,
        error: 'Invalid email or password',
      },
      null,
      2
    ),
  },
  {
    id: 'teacher-send-otp',
    title: 'Teacher Send Phone OTP',
    method: 'POST',
    path: '/api/teacher/auth/send-otp',
    description:
      'Generates a 4-digit OTP valid for 10 minutes for an active teacher matching the phone number (last 10 digits).',
    requestBody: JSON.stringify(
      {
        phone: '9876543210',
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        message: 'OTP sent successfully',
        phone: '9876543210',
        expiresInMinutes: 10,
        otp: '1234',
      },
      null,
      2
    ),
    errorResponse: JSON.stringify(
      {
        success: false,
        error: 'No teacher found with this phone number',
      },
      null,
      2
    ),
  },
  {
    id: 'teacher-verify-otp',
    title: 'Teacher Verify Phone OTP',
    method: 'POST',
    path: '/api/teacher/auth/verify-otp',
    description:
      'Verifies the 4-digit OTP, marks it as used, sets the teacher_session cookie, and returns a JWT token with teacher profile.',
    requestBody: JSON.stringify(
      {
        phone: '9876543210',
        otp: '1234',
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        token: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
        teacher: {
          id: 'uuid-here',
          institutionId: 'inst-id',
          username: 'kamlesh.k',
          name: 'Kamlesh Kumar',
          email: 'teacher@institute.com',
          contact: '9876543210',
          assignedClasses: ['Class 10-A'],
          avatar: null,
        },
      },
      null,
      2
    ),
    errorResponse: JSON.stringify(
      {
        success: false,
        error: 'Invalid or expired OTP',
      },
      null,
      2
    ),
  },
  {
    id: 'teacher-forgot-password-send-otp',
    title: 'Teacher Forgot Password Step 1 — Send OTP',
    method: 'POST',
    path: '/api/teacher/auth/forgot-password/send-otp',
    description:
      'Step 1: Matches active teacher by username/email/phone + optional Other Details (registrationNo / dob), and generates default OTP 1234 valid for 10 minutes.',
    requestBody: JSON.stringify(
      {
        username: 'sudhirawat123@gmail.com',
        registrationNo: '',
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        message: 'OTP sent successfully',
        teacherId: 'teacher-uuid',
        username: 'sudhirawat123@gmail.com',
        maskedPhone: '******0099',
        otp: '1234',
        expiresInMinutes: 10,
      },
      null,
      2
    ),
    errorResponse: JSON.stringify(
      { success: false, error: 'No teacher found matching these details' },
      null,
      2
    ),
  },
  {
    id: 'teacher-forgot-password-verify-otp',
    title: 'Teacher Forgot Password Step 2 — Verify OTP',
    method: 'POST',
    path: '/api/teacher/auth/forgot-password/verify-otp',
    description:
      'Step 2: Verifies OTP (1234) for the teacher username/phone and returns a one-time resetToken.',
    requestBody: JSON.stringify(
      {
        username: 'sudhirawat123@gmail.com',
        otp: '1234',
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        message: 'OTP verified successfully',
        teacherId: 'teacher-uuid',
        resetToken: 'reset-uuid-token',
      },
      null,
      2
    ),
    errorResponse: JSON.stringify(
      { success: false, error: 'Invalid or expired OTP' },
      null,
      2
    ),
  },
  {
    id: 'teacher-forgot-password-reset',
    title: 'Teacher Forgot Password Step 3 — Set New Password',
    method: 'POST',
    path: '/api/teacher/auth/forgot-password/reset-password',
    description:
      'Step 3: Resets the teacher password using the resetToken from Step 2.',
    requestBody: JSON.stringify(
      {
        resetToken: 'reset-uuid-token',
        newPassword: 'new_secure_password',
        confirmPassword: 'new_secure_password',
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        message: 'Password reset successfully',
        teacherId: 'teacher-uuid',
      },
      null,
      2
    ),
    errorResponse: JSON.stringify(
      { success: false, error: 'Invalid or expired reset token' },
      null,
      2
    ),
  },
  {
    id: 'student-login',
    title: 'Student Login (Email / Admission No. & Password)',
    method: 'POST',
    path: '/api/student/auth/login',
    description:
      'Authenticates an active student using email or admission number and password. Sets the student_session cookie and returns a JWT token.',
    requestBody: JSON.stringify(
      {
        email: 'amanyadav@gmail.com',
        password: 'your_password',
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        token: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
        student: {
          id: 'uuid-here',
          institutionId: 'inst-id',
          admissionNo: 'ADM-6666',
          rollNo: 1,
          name: 'Aman Yadav',
          email: 'amanyadav@gmail.com',
          contact: '9876543210',
          className: 'Class 1',
          sectionName: 'A',
          avatar: null,
        },
      },
      null,
      2
    ),
    errorResponse: JSON.stringify(
      {
        success: false,
        error: 'Invalid credentials',
      },
      null,
      2
    ),
  },
  {
    id: 'student-send-otp',
    title: 'Student Send OTP (Username / Phone)',
    method: 'POST',
    path: '/api/student/auth/send-otp',
    description:
      'Generates default 4-digit OTP (1234) valid for 10 minutes for an active student matching username (admissionNo, email, name) or phone number.',
    requestBody: JSON.stringify(
      {
        username: 'amanyadav@gmail.com',
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        message: 'OTP sent successfully',
        studentId: '5cf9430c-78b6-4412-b467-1063cb2a9b1d',
        username: 'amanyadav@gmail.com',
        phone: '9876543210',
        maskedPhone: '******3210',
        otp: '1234',
        expiresInMinutes: 10,
      },
      null,
      2
    ),
    errorResponse: JSON.stringify(
      {
        success: false,
        error: 'No student found with this username or phone number',
      },
      null,
      2
    ),
  },
  {
    id: 'student-verify-otp',
    title: 'Student Verify OTP (Username / Phone)',
    method: 'POST',
    path: '/api/student/auth/verify-otp',
    description:
      'Verifies the 4-digit OTP (1234), marks it as used, sets the student_session cookie, and returns a JWT token with student profile (studentId, classId, sectionId).',
    requestBody: JSON.stringify(
      {
        username: 'amanyadav@gmail.com',
        otp: '1234',
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        token: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
        student: {
          id: '5cf9430c-78b6-4412-b467-1063cb2a9b1d',
          studentId: '5cf9430c-78b6-4412-b467-1063cb2a9b1d',
          institutionId: 'a0875b6f-a3bd-4d73-8d8e-322adc930455',
          admissionNo: 'ADM-1796490156676',
          rollNo: '01',
          name: 'Aman Yadav',
          email: 'amanyadav@gmail.com',
          contact: '9876543210',
          classId: 'c088ac3d-40a8-4fc8-8ad0-d8594f83eb8b',
          sectionId: 'f11ddeb4-f076-431c-abce-70d8bc4b902c',
          avatar: null,
        },
      },
      null,
      2
    ),
    errorResponse: JSON.stringify(
      {
        success: false,
        error: 'Invalid or expired OTP',
      },
      null,
      2
    ),
  },
  {
    id: 'teacher-gate-pass-list-onetime',
    title: 'Teacher Gate Pass — Show One-Time Gate Passes',
    method: 'GET',
    path: '/api/teacher/gate-pass',
    description:
      'Fetches One-Time Gate Passes (Student & Visitor) for Recent Visits. Supports search, userType (All/Student/Visitor), fromDate, and toDate.',
    requestBody: JSON.stringify(
      {
        institutionId: 'inst-id',
        passType: 'one-time',
        userType: 'All',
        search: '',
        fromDate: '',
        toDate: '',
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        summary: { totalPasses: 2, todayPasses: 1, studentPasses: 1, visitorPasses: 1 },
        count: 2,
        data: [
          {
            id: 'gate-pass-uuid',
            passType: 'one-time',
            userType: 'Student',
            studentName: 'Ansh',
            rollNo: '19',
            className: 'Class V',
            sectionName: 'B',
            receiverName: 'Kamlesh',
            receiverRelation: 'Brother',
            receiverMobile: '9999999999',
            entryGate: 'Entry Gate - 1',
            exitGate: 'Exit Gate - 3',
            visitDate: '2025-01-03',
            status: 'Active',
          },
        ],
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ success: false, error: 'institutionId is required (or pass Teacher Bearer token)' }, null, 2),
  },
  {
    id: 'teacher-gate-pass-list-permanent',
    title: 'Teacher Gate Pass — Show Permanent Gate Passes',
    method: 'GET',
    path: '/api/teacher/gate-pass',
    description:
      'Fetches Permanent Gate Passes (Registrations & Recent Visits) scoped to institutionId.',
    requestBody: JSON.stringify(
      {
        institutionId: 'inst-id',
        passType: 'permanent',
        userType: 'All',
        search: '',
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        summary: { totalPasses: 3, todayPasses: 0, studentPasses: 3, visitorPasses: 0 },
        count: 3,
        data: [
          {
            id: 'gate-pass-uuid',
            passType: 'permanent',
            userType: 'Student',
            studentName: 'Ansh',
            rollNo: '19',
            className: 'Class V',
            sectionName: 'B',
            receiverName: 'Kamlesh',
            receiverRelation: 'Brother',
            receiverMobile: '9999999999',
            entryGate: 'Entry Gate - 1',
            exitGate: 'Exit Gate - 2',
            validFrom: '2025-06-03',
            validTo: '2026-03-31',
            status: 'Active',
          },
        ],
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ success: false, error: 'institutionId is required (or pass Teacher Bearer token)' }, null, 2),
  },
  {
    id: 'teacher-gate-pass-create',
    title: 'Teacher Gate Pass — Create One-Time Pass (Student Relative)',
    method: 'POST',
    path: '/api/teacher/gate-pass',
    description:
      'Creates a One-Time Gate Pass for Student Relative with all app fields: student details, parent OTP, receiver photo, visit date/time, gates, reason, and remarks.',
    requestBody: JSON.stringify(
      {
        institutionId: 'inst-id',
        passType: 'one-time',
        userType: 'Student',
        className: 'Class V',
        sectionName: 'B',
        studentId: 'student-uuid',
        studentName: 'Ansh',
        rollNo: '19',
        parentName: 'Rajesh Sharma',
        parentsMobile: '9999999999',
        otpVerified: true,
        receiverName: 'Kamlesh',
        receiverMobile: '9999999999',
        receiverRelation: 'Brother',
        vehicleNo: 'DL01AB1234',
        photoUrl: 'data:image/jpeg;base64,...',
        visitDate: '2026-12-22',
        visitTime: '12:21 PM',
        entryGate: 'Entry Gate - 1',
        exitGate: 'Exit Gate - 3',
        reason: 'Early Pickup',
        remarks: 'Verified parent OTP and photo',
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        message: 'Gate pass created successfully',
        data: {
          id: 'gate-pass-uuid',
          institutionId: 'inst-id',
          passType: 'one-time',
          userType: 'Student',
          studentName: 'Ansh',
          rollNo: '19',
          className: 'Class V',
          sectionName: 'B',
          parentName: 'Rajesh Sharma',
          parentsMobile: '9999999999',
          receiverName: 'Kamlesh',
          receiverMobile: '9999999999',
          receiverRelation: 'Brother',
          visitDate: '2026-12-22',
          visitTime: '12:21 PM',
          entryGate: 'Entry Gate - 1',
          exitGate: 'Exit Gate - 3',
          status: 'Active',
        },
      },
      null,
      2
    ),
    errorResponse: JSON.stringify(
      {
        success: false,
        error: 'institutionId is required (or pass Teacher Bearer token)',
      },
      null,
      2
    ),
  },
  {
    id: 'teacher-gate-pass-visitor',
    title: 'Teacher Gate Pass — Create Visitor Gate Pass',
    method: 'POST',
    path: '/api/teacher/gate-pass',
    description:
      'Creates a Visitor Gate Pass with all app fields: visitorName, visitorMobile, vehicleNo, photoUrl, visitDate, visitTime, entryGate, exitGate, reason, and remarks.',
    requestBody: JSON.stringify(
      {
        institutionId: 'inst-id',
        passType: 'one-time',
        userType: 'Visitor',
        visitorName: 'Kamlesh',
        visitorMobile: '9999999999',
        vehicleNo: 'DL01AB1234',
        photoUrl: 'data:image/jpeg;base64,...',
        visitDate: '2026-12-22',
        visitTime: '12:21 PM',
        entryGate: 'Entry Gate - 1',
        exitGate: 'Exit Gate - 3',
        reason: 'Parent Meeting',
        remarks: 'Checked ID and photo at gate',
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        message: 'Gate pass created successfully',
        data: {
          id: 'gate-pass-uuid',
          institutionId: 'inst-id',
          passType: 'one-time',
          userType: 'Visitor',
          visitorName: 'Kamlesh',
          visitDate: '2026-12-22',
          visitTime: '12:21 PM',
          entryGate: 'Entry Gate - 1',
          exitGate: 'Exit Gate - 3',
          status: 'Active',
        },
      },
      null,
      2
    ),
    errorResponse: JSON.stringify(
      {
        success: false,
        error: 'visitorName is required',
      },
      null,
      2
    ),
  },
  {
    id: 'teacher-gate-pass-permanent',
    title: 'Teacher Gate Pass — Create Permanent Gate Pass (All Columns)',
    method: 'POST',
    path: '/api/teacher/gate-pass',
    description:
      'Creates a Permanent Gate Pass with all columns: student details, receiver details, Aadhar No, Aadhar Front/Back photos, Receiver photo, Valid From/To, Vehicle No, Gates, Reason, and Remarks.',
    requestBody: JSON.stringify(
      {
        institutionId: 'inst-id',
        passType: 'permanent',
        userType: 'Student',
        className: 'Class V',
        sectionName: 'B',
        studentName: 'Ansh',
        rollNo: '19',
        parentName: 'Rajesh Sharma',
        parentsMobile: '9999999999',
        receiverName: 'Rajesh Sharma',
        receiverMobile: '9999999999',
        receiverRelation: 'Father',
        aadharNo: '123456789012',
        aadharFrontUrl: 'data:image/jpeg;base64,...',
        aadharBackUrl: 'data:image/jpeg;base64,...',
        photoUrl: 'data:image/jpeg;base64,...',
        validFrom: '2026-12-24',
        validTo: '2027-03-31',
        vehicleNo: 'DL01AB1234',
        entryGate: 'Entry Gate - 1',
        exitGate: 'Exit Gate - 2',
        reason: 'Daily School Pickup',
        remarks: 'Verified Aadhar and Photo',
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        message: 'Gate pass created successfully',
        data: {
          id: 'gate-pass-uuid',
          institutionId: 'inst-id',
          passType: 'permanent',
          userType: 'Student',
          studentName: 'Ansh',
          rollNo: '19',
          className: 'Class V',
          sectionName: 'B',
          parentName: 'Rajesh Sharma',
          parentsMobile: '9999999999',
          receiverName: 'Rajesh Sharma',
          receiverMobile: '9999999999',
          receiverRelation: 'Father',
          aadharNo: '123456789012',
          aadharFrontUrl: 'data:image/jpeg;base64,...',
          aadharBackUrl: 'data:image/jpeg;base64,...',
          photoUrl: 'data:image/jpeg;base64,...',
          validFrom: '2026-12-24',
          validTo: '2027-03-31',
          vehicleNo: 'DL01AB1234',
          entryGate: 'Entry Gate - 1',
          exitGate: 'Exit Gate - 2',
          reason: 'Daily School Pickup',
          remarks: 'Verified Aadhar and Photo',
          status: 'Active',
        },
      },
      null,
      2
    ),
    errorResponse: JSON.stringify(
      {
        success: false,
        error: 'institutionId is required (or pass Teacher Bearer token)',
      },
      null,
      2
    ),
  },
  {
    id: 'teacher-gate-pass-permanent-entry-get',
    title: 'Teacher Gate Pass — Permanent Entry: Get Registered Receivers',
    method: 'GET',
    path: '/api/teacher/gate-pass/permanent-entry',
    description:
      'Fetches registered permanent gate pass receivers (with registered photoUrl, mobile, relation) for the selected student/class.',
    requestBody: JSON.stringify(
      { institutionId: 'inst-id', className: 'Class V', sectionName: 'B', studentName: 'Ansh', rollNo: '19' },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        count: 1,
        data: [
          {
            id: 'pass-uuid',
            studentName: 'Ansh',
            receiverName: 'Rajesh Sharma',
            receiverMobile: '9999999999',
            receiverRelation: 'Father',
            photoUrl: 'data:image/jpeg;base64,...',
          },
        ],
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ success: false, error: 'institutionId is required (or pass Teacher Bearer token)' }, null, 2),
  },
  {
    id: 'teacher-gate-pass-permanent-entry-post',
    title: 'Teacher Gate Pass — Permanent Entry: Save Live Check Entry',
    method: 'POST',
    path: '/api/teacher/gate-pass/permanent-entry',
    description:
      'Records a Permanent Gate Pass visitor/relative entry with registered photo, live check photo, faceVerified flag, visit date/time, gates, vehicleNo, reason, and remarks.',
    requestBody: JSON.stringify(
      {
        institutionId: 'inst-id',
        parentPassId: 'pass-uuid',
        className: 'Class V',
        sectionName: 'B',
        studentName: 'Ansh',
        rollNo: '19',
        receiverName: 'Rajesh Sharma',
        receiverMobile: '9999999999',
        receiverRelation: 'Father',
        photoUrl: 'data:image/jpeg;base64,...',
        liveCheckPhotoUrl: 'data:image/jpeg;base64,...',
        faceVerified: true,
        visitDate: '2026-12-22',
        visitTime: '12:24 PM',
        entryGate: 'Entry Gate - 1',
        exitGate: 'Exit Gate - 2',
        vehicleNo: 'DL01AB1234',
        reason: 'Regular Pickup',
        remarks: 'Live face verified',
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        message: 'Permanent visitor entry recorded successfully',
        data: { id: 'entry-uuid', passType: 'permanent', receiverName: 'Rajesh Sharma', faceVerified: true, status: 'Active' },
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ success: false, error: 'institutionId and receiverName are required' }, null, 2),
  },
  {
    id: 'teacher-gate-pass-send-otp',
    title: 'Teacher Gate Pass — Send Parent OTP',
    method: 'POST',
    path: '/api/teacher/gate-pass/send-otp',
    description:
      'Sends a 4-digit verification OTP to the parent mobile number for One-Time Gate Pass authorization.',
    requestBody: JSON.stringify(
      {
        institutionId: 'inst-id',
        parentsMobile: '9999999999',
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        message: 'OTP sent to parent mobile number',
        parentsMobile: '9999999999',
        expiresInMinutes: 10,
        otp: '1234',
      },
      null,
      2
    ),
    errorResponse: JSON.stringify(
      {
        success: false,
        error: 'institutionId and valid 10-digit parentsMobile are required',
      },
      null,
      2
    ),
  },
  {
    id: 'teacher-gate-pass-verify-otp',
    title: 'Teacher Gate Pass — Verify Parent OTP',
    method: 'POST',
    path: '/api/teacher/gate-pass/verify-otp',
    description:
      'Verifies the 4-digit OTP sent to the parent mobile number for One-Time Gate Pass authorization.',
    requestBody: JSON.stringify(
      {
        institutionId: 'inst-id',
        parentsMobile: '9999999999',
        otp: '1234',
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        verified: true,
        message: 'Parent OTP verified successfully',
        institutionId: 'inst-id',
        parentsMobile: '9999999999',
        verifiedAt: '2026-12-26T11:50:00.000Z',
      },
      null,
      2
    ),
    errorResponse: JSON.stringify(
      {
        success: false,
        verified: false,
        error: 'Invalid or expired OTP',
      },
      null,
      2
    ),
  },
  {
    id: 'teacher-academic-calendar',
    title: 'Teacher Academic Calendar — Full Month Date-Wise & Classes',
    method: 'GET',
    path: '/api/teacher/academic-calendar',
    description:
      'Returns class & section dropdowns (classes), every day of the month (days with dayStatus & events), and flat events list (data).',
    requestBody: JSON.stringify(
      {
        institutionId: 'inst-id',
        month: '2026-06',
        className: 'All Classes',
        sectionName: 'All Sections',
        eventType: '',
        isHoliday: '',
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        count: 1,
        data: [
          {
            id: 'event-uuid',
            instituteName: 'Cosmopolitan Inter',
            title: 'Winter Vacation',
            eventType: 'Holiday',
            isHoliday: true,
            holidayType: 'Full Day',
            startDate: '2026-12-25',
            endDate: '2026-12-31',
            allDay: true,
            startTime: '',
            endTime: '',
            location: 'Campus',
            targetClasses: ['All Classes'],
            color: '#0d9488',
            description: 'Winter break for all classes',
          },
        ],
      },
      null,
      2
    ),
    errorResponse: JSON.stringify(
      {
        success: false,
        error: 'Internal server error',
      },
      null,
      2
    ),
  },
  {
    id: 'teacher-transport-routes',
    title: 'Teacher Transport — List School Van Routes',
    method: 'GET',
    path: '/api/teacher/transport/routes',
    description:
      'Fetches all school van/bus routes, stoppages, assigned vehicles, and drivers for the institution. Supports search query param.',
    requestBody: JSON.stringify(
      {
        institutionId: 'inst-id',
        search: '',
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        count: 1,
        data: [
          {
            id: 'route-uuid',
            institutionId: 'inst-id',
            routeCode: 'RT-01',
            routeName: 'Gurgaon to Noida',
            vehicleName: 'Mini Bus',
            vehicleNo: 'UP32BN8900',
            vehicleType: 'Bus',
            driverName: 'Ashok Kumar',
            driverContact: '87654112009',
            startLocation: 'Noida Sector 1',
            startTime: '07:15 AM',
            endLocation: 'Noida Sector 2',
            endTime: '08:30 AM',
            stoppages: ['Noida Sector 1', 'Noida Sector 2'],
            studentCount: 142,
            status: 'Active',
          },
        ],
      },
      null,
      2
    ),
    errorResponse: JSON.stringify(
      {
        success: false,
        error: 'institutionId is required (or pass Teacher Bearer token)',
      },
      null,
      2
    ),
  },
  {
    id: 'teacher-transport-vans',
    title: 'Teacher Transport — Step 2: Vans on Route',
    method: 'GET',
    path: '/api/teacher/transport/vans',
    description:
      'Step 2: Fetches assigned vehicles (Bus/Van/Auto), driver details, and student counts for a route. Supports routeId, vehicleType (All/Bus/Van/Auto), and search.',
    requestBody: JSON.stringify(
      { institutionId: 'inst-id', routeId: '', vehicleType: 'All', search: '' },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        count: 1,
        data: [
          {
            routeId: 'route-uuid',
            routeCode: 'RT-01',
            routeName: 'Delhi — Noida Express Route',
            vehicleNo: 'UP 32 AB 1234',
            vehicleType: 'School Bus',
            driverName: 'Deepak Kumar',
            driverContact: '9876543210',
            assignedStudents: 38,
            capacity: 40,
            status: 'Active',
          },
        ],
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ success: false, error: 'institutionId is required (or pass Teacher Bearer token)' }, null, 2),
  },
  {
    id: 'teacher-transport-van-classes',
    title: 'Teacher Transport — Step 3: School Van Classes',
    method: 'GET',
    path: '/api/teacher/transport/van-classes',
    description:
      'Step 3: Fetches class & section breakdown (total students, boys, girls) for a selected van/vehicleNo.',
    requestBody: JSON.stringify(
      { institutionId: 'inst-id', vehicleNo: '', className: 'All Classes', sectionName: 'All Sections' },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        vehicleNo: 'UP 32 AB 1234',
        count: 1,
        data: [{ className: 'Class V', sectionName: 'A', studentCount: 12, boysCount: 7, girlsCount: 5 }],
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ success: false, error: 'institutionId is required (or pass Teacher Bearer token)' }, null, 2),
  },
  {
    id: 'teacher-transport-van-students',
    title: 'Teacher Transport — Step 4: Van Student Details',
    method: 'GET',
    path: '/api/teacher/transport/van-students',
    description:
      'Step 4: Fetches assigned students (name, gender, rollNo, admissionNo, pickupStop, pickupTime, contact) for a van & class.',
    requestBody: JSON.stringify(
      { institutionId: 'inst-id', vehicleNo: '', className: 'Class V', sectionName: 'A', search: '' },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        count: 1,
        data: [
          {
            id: 'student-uuid',
            name: 'Abhi Kumar',
            gender: 'Male',
            rollNo: 17,
            admissionNo: '123456',
            pickupStop: 'Sector 15 Community Gate',
            pickupTime: '07:15 AM',
            contact: '9876543210',
          },
        ],
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ success: false, error: 'institutionId is required (or pass Teacher Bearer token)' }, null, 2),
  },
  {
    id: 'teacher-notices-list',
    title: 'Teacher Student Notice Board — List Notices',
    method: 'GET',
    path: '/api/teacher/notices',
    description:
      'Fetches student notice board items with stats (totalNotices, pinnedCount, urgentCount, scheduledCount). Supports category, classId, sectionId, studentId, className, date, isScheduled, and search query params.',
    requestBody: JSON.stringify(
      {
        category: 'All',
        classId: 'c088ac3d-40a8-4fc8-8ad0-d8594f83eb8b',
        sectionId: 'f11ddeb4-f076-431c-abce-70d8bc4b902c',
        studentId: '',
        isScheduled: '',
        search: '',
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        stats: { totalNotices: 5, pinnedCount: 2, urgentCount: 1, scheduledCount: 1 },
        data: [
          {
            id: 'notice-uuid',
            title: 'Upcoming Mid-Term Examination Timetable & Guidelines',
            category: 'Urgent',
            message: 'Mid-term theory examinations will commence from Monday...',
            isPinned: true,
            recipientsType: 'Selected Class',
            classId: 'c088ac3d-40a8-4fc8-8ad0-d8594f83eb8b',
            sectionId: 'f11ddeb4-f076-431c-abce-70d8bc4b902c',
            studentIds: ['5cf9430c-78b6-4412-b467-1063cb2a9b1d'],
            isScheduled: true,
            scheduleDate: '2026-12-28',
            scheduleTime: '09:30 AM',
            fileName: 'MidTerm_Datesheet_Oct2025.pdf',
          },
        ],
      },
      null,
      2
    ),
    errorResponse: JSON.stringify(
      {
        success: false,
        error: 'Internal server error',
      },
      null,
      2
    ),
  },
  {
    id: 'teacher-notices-create',
    title: 'Teacher Student Notice Board — Create / Publish Notice',
    method: 'POST',
    path: '/api/teacher/notices',
    description:
      'Publishes or schedules a new notice with category, attachment, pin toggle, classId/sectionId, multiple studentIds, and scheduleDate/scheduleTime (required when isScheduled is true).',
    requestBody: JSON.stringify(
      {
        institutionId: 'a0875b6f-a3bd-4d73-8d8e-322adc930455',
        title: 'Parent-Teacher Meeting (PTM) for Term-1 Evaluation',
        category: 'Academic',
        message: 'Dear Parents & Students, PTM is scheduled for this Saturday...',
        isPinned: true,
        recipientsType: 'Selected Students',
        classId: 'c088ac3d-40a8-4fc8-8ad0-d8594f83eb8b',
        sectionId: 'f11ddeb4-f076-431c-abce-70d8bc4b902c',
        studentIds: ['5cf9430c-78b6-4412-b467-1063cb2a9b1d'],
        fileName: 'PTM_Schedule.pdf',
        fileUrl: '',
        isScheduled: true,
        scheduleDate: '2026-12-28',
        scheduleTime: '10:30 AM',
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        message: 'Notice scheduled successfully',
        data: {
          id: 'notice-uuid',
          title: 'Parent-Teacher Meeting (PTM) for Term-1 Evaluation',
          category: 'Academic',
          isPinned: true,
          classId: 'c088ac3d-40a8-4fc8-8ad0-d8594f83eb8b',
          sectionId: 'f11ddeb4-f076-431c-abce-70d8bc4b902c',
          studentIds: ['5cf9430c-78b6-4412-b467-1063cb2a9b1d'],
          isScheduled: true,
          scheduleDate: '2026-12-28',
          scheduleTime: '10:30 AM',
          scheduleAt: '2026-12-28 10:30 AM',
        },
      },
      null,
      2
    ),
    errorResponse: JSON.stringify(
      {
        success: false,
        error: 'title and message are required',
      },
      null,
      2
    ),
  },
  {
    id: 'teacher-phonebook',
    title: 'Teacher Phonebook — Student & Parent Contacts',
    method: 'GET',
    path: '/api/teacher/phonebook',
    description:
      'Fetches class-wise student directory and parent/guardian contacts (Father, Mother, Primary mobile) scoped to institutionId. Supports className, sectionName, and search.',
    requestBody: JSON.stringify(
      {
        institutionId: 'inst-id',
        className: 'All Classes',
        sectionName: 'All Sections',
        search: '',
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        summary: { totalClasses: 1, totalStudents: 1 },
        classes: [
          {
            classId: 'c088ac3d-40a8-4fc8-8ad0-d8594f83eb8b',
            sectionId: 'f11ddeb4-f076-431c-abce-70d8bc4b902c',
            className: 'Class 1',
            sectionName: 'A',
            classTeacherName: 'Sudhir Rawat',
            studentCount: 1,
          },
        ],
        students: [
          {
            id: '5cf9430c-78b6-4412-b467-1063cb2a9b1d',
            studentId: '5cf9430c-78b6-4412-b467-1063cb2a9b1d',
            admissionNo: 'ADM-1796490156676',
            rollNo: '01',
            name: 'Aman Yadav',
            classId: 'c088ac3d-40a8-4fc8-8ad0-d8594f83eb8b',
            sectionId: 'f11ddeb4-f076-431c-abce-70d8bc4b902c',
            className: 'Class 1',
            sectionName: 'A',
            primaryMobile: '9876543210',
            fatherName: '',
            fatherMobile: '9876543210',
            motherName: '',
            motherMobile: '',
            avatar: null,
          },
        ],
      },
      null,
      2
    ),
    errorResponse: JSON.stringify(
      {
        success: false,
        error: 'institutionId is required (or pass Teacher Bearer token)',
      },
      null,
      2
    ),
  },
  {
    id: 'teacher-phonebook-students',
    title: 'Teacher Phonebook — Step 2: Class Student Directory',
    method: 'GET',
    path: '/api/teacher/phonebook/students',
    description:
      'Step 2: Fetches student directory for a selected classId & sectionId with search by Name, Roll No., or Mobile No.',
    requestBody: JSON.stringify(
      {
        institutionId: 'a0875b6f-a3bd-4d73-8d8e-322adc930455',
        classId: 'c088ac3d-40a8-4fc8-8ad0-d8594f83eb8b',
        sectionId: 'f11ddeb4-f076-431c-abce-70d8bc4b902c',
        search: '',
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        classId: 'c088ac3d-40a8-4fc8-8ad0-d8594f83eb8b',
        sectionId: 'f11ddeb4-f076-431c-abce-70d8bc4b902c',
        count: 1,
        data: [
          {
            id: '5cf9430c-78b6-4412-b467-1063cb2a9b1d',
            studentId: '5cf9430c-78b6-4412-b467-1063cb2a9b1d',
            name: 'Aman Yadav',
            gender: 'Male',
            rollNo: '01',
            admissionNo: 'ADM-1796490156676',
            classId: 'c088ac3d-40a8-4fc8-8ad0-d8594f83eb8b',
            sectionId: 'f11ddeb4-f076-431c-abce-70d8bc4b902c',
            className: 'Class 1',
            sectionName: 'A',
            primaryMobile: '9876543210',
          },
        ],
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ success: false, error: 'institutionId is required (or pass Teacher Bearer token)' }, null, 2),
  },
  {
    id: 'teacher-phonebook-contacts',
    title: 'Teacher Phonebook — Step 3: Parent & Guardian Contacts',
    method: 'GET',
    path: '/api/teacher/phonebook/student-uuid',
    description:
      'Step 3: Fetches Father, Mother, and Primary/Student mobile numbers for a clicked student.',
    requestBody: JSON.stringify(
      {
        institutionId: 'a0875b6f-a3bd-4d73-8d8e-322adc930455',
        studentId: '5cf9430c-78b6-4412-b467-1063cb2a9b1d',
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        data: {
          id: 'student-uuid',
          name: 'Abhi Kumar',
          rollNo: 1,
          admissionNo: '1201',
          contacts: {
            fatherName: '',
            fatherMobile: '9876543210',
            motherName: '',
            motherMobile: '',
            primaryMobile: '9876543210',
          },
        },
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ success: false, error: 'Student not found for this institution' }, null, 2),
  },
  {
    id: 'teacher-fees-directory',
    title: 'Teacher Fee Collection — Class & Student Directory',
    method: 'GET',
    path: '/api/teacher/fees-collection',
    description:
      'Fetches class-wise paid/unpaid summary and student fee directory scoped to institutionId. Supports className, sectionName, status (paid/unpaid), and search.',
    requestBody: JSON.stringify(
      {
        institutionId: 'inst-id',
        className: 'All Classes',
        sectionName: 'All Sections',
        status: 'all',
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        summary: { totalStudents: 45, paidCount: 25, unpaidCount: 20 },
        classes: [{ className: 'Class V', sectionName: 'A', totalStudents: 45, paidCount: 25, unpaidCount: 20 }],
        students: [
          {
            id: 'student-uuid',
            admissionNo: '1201',
            rollNo: 1,
            name: 'Abhi Kumar',
            className: 'Class V',
            sectionName: 'A',
            feesStatus: 'Pending',
            fee: 4000,
          },
        ],
      },
      null,
      2
    ),
    errorResponse: JSON.stringify(
      {
        success: false,
        error: 'institutionId is required (or pass Teacher Bearer token)',
      },
      null,
      2
    ),
  },
  {
    id: 'teacher-fees-pay',
    title: 'Teacher Fee Collection — Submit Payment (Online Manual / Offline Cash)',
    method: 'POST',
    path: '/api/teacher/fees-collection/pay',
    description:
      'Submits a fee payment (Online Manual UPI/Bank or Offline Cash) into the institute verification queue.',
    requestBody: JSON.stringify(
      {
        institutionId: 'inst-id',
        studentId: 'student-uuid',
        paymentMode: 'online_manual',
        amount: 4000,
        selectedHeads: ['Class Fee'],
        bankName: 'State Bank of India',
        bankAccountNo: '0341101990',
        utrNo: 'UTR123456789',
        notes: 'May 2026 fee payment',
        proofAttachments: [],
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        message: 'Fee payment submitted for verification',
        data: {
          id: 'queue-uuid',
          institutionId: 'inst-id',
          studentName: 'Abhi Kumar',
          receiptNo: 'REC-2026-12345',
          feeType: 'Class Fee',
          amount: 4000,
          status: 'Pending',
        },
      },
      null,
      2
    ),
    errorResponse: JSON.stringify(
      {
        success: false,
        error: 'institutionId, studentId, and positive amount are required',
      },
      null,
      2
    ),
  },
  {
    id: 'teacher-classes-list',
    title: 'Class & Section — 1. Get All Classes',
    method: 'GET',
    path: '/api/teacher/classes',
    description:
      'Fetches all classes (with section & student counts) for the institution.',
    requestBody: JSON.stringify(
      {
        institutionId: 'inst-id',
        search: '',
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        count: 1,
        data: [{ className: 'Class V', sectionName: 'A', studentCount: 40 }],
      },
      null,
      2
    ),
    errorResponse: JSON.stringify(
      {
        success: false,
        error: 'institutionId is required (or pass Teacher Bearer token)',
      },
      null,
      2
    ),
  },
  {
    id: 'teacher-sections-list',
    title: 'Class & Section — 2. Get Sections (by Class)',
    method: 'GET',
    path: '/api/teacher/sections',
    description:
      'Fetches distinct sections and student counts for a selected className (or all classes).',
    requestBody: JSON.stringify(
      {
        institutionId: 'inst-id',
        className: 'Class V',
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        className: 'Class V',
        count: 2,
        data: [
          { sectionName: 'A', studentCount: 40 },
          { sectionName: 'B', studentCount: 38 },
        ],
      },
      null,
      2
    ),
    errorResponse: JSON.stringify(
      {
        success: false,
        error: 'institutionId is required (or pass Teacher Bearer token)',
      },
      null,
      2
    ),
  },
  {
    id: 'teacher-students-list',
    title: 'Teacher Students — All Students in Class',
    method: 'GET',
    path: '/api/teacher/students',
    description:
      'Step 2: Fetches all students for a selected classId & sectionId, with search support.',
    requestBody: JSON.stringify(
      {
        institutionId: 'a0875b6f-a3bd-4d73-8d8e-322adc930455',
        classId: 'c088ac3d-40a8-4fc8-8ad0-d8594f83eb8b',
        sectionId: 'f11ddeb4-f076-431c-abce-70d8bc4b902c',
        search: '',
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        classId: 'c088ac3d-40a8-4fc8-8ad0-d8594f83eb8b',
        sectionId: 'f11ddeb4-f076-431c-abce-70d8bc4b902c',
        count: 1,
        data: [
          {
            id: '5cf9430c-78b6-4412-b467-1063cb2a9b1d',
            studentId: '5cf9430c-78b6-4412-b467-1063cb2a9b1d',
            name: 'Aman Yadav',
            gender: 'Male',
            rollNo: '01',
            admissionNo: 'ADM-1796490156676',
            contact: '9876543210',
            classId: 'c088ac3d-40a8-4fc8-8ad0-d8594f83eb8b',
            sectionId: 'f11ddeb4-f076-431c-abce-70d8bc4b902c',
            className: 'Class 1',
            sectionName: 'A',
            avatar: null,
          },
        ],
      },
      null,
      2
    ),
    errorResponse: JSON.stringify(
      {
        success: false,
        error: 'institutionId is required (or pass Teacher Bearer token)',
      },
      null,
      2
    ),
  },
  {
    id: 'teacher-student-detail',
    title: 'Teacher Student Profile — Full Detail (Admission, Student, Parents, Address, Prev.)',
    method: 'GET',
    path: '/api/teacher/students/student-uuid',
    description:
      'Step 3: Fetches full student profile tabs (Admission, Student, Parents, Address, Previous School) scoped to institutionId and studentId.',
    requestBody: JSON.stringify(
      {
        institutionId: 'a0875b6f-a3bd-4d73-8d8e-322adc930455',
        studentId: '5cf9430c-78b6-4412-b467-1063cb2a9b1d',
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        data: {
          id: 'student-uuid',
          name: 'Abhi Kumar',
          rollNo: 17,
          type: 'Old',
          gender: 'Male',
          category: 'OBC',
          rte: 'NO',
          admission: { academicYear: '2025-26', admissionNo: '5d11313', className: 'Class V', sectionName: 'A' },
          student: { dob: '2015-05-10', contact: '9999999999' },
          parents: { fatherName: 'Suresh Kumar', fatherMobile: '9999999999' },
          address: { presentAddress: 'Noida', city: 'Noida' },
          previousSchool: { schoolName: '' },
        },
      },
      null,
      2
    ),
    errorResponse: JSON.stringify(
      {
        success: false,
        error: 'Student not found for this institution',
      },
      null,
      2
    ),
  },
  {
    id: 'teacher-hw-assign-step1-classes',
    title: 'Teacher Assign Homework — Step 1: Select Class & Section',
    method: 'GET',
    path: '/api/teacher/homework/assign/classes',
    description:
      'Step 1: Lists classes & sections with classId, sectionId, studentCount, classTeacherId, and classTeacherName.',
    requestBody: JSON.stringify(
      {
        institutionId: 'a0875b6f-a3bd-4d73-8d8e-322adc930455',
        date: '2027-01-01',
        classId: '',
        sectionId: '',
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        date: '2027-01-01',
        count: 1,
        data: [
          {
            classId: 'c088ac3d-40a8-4fc8-8ad0-d8594f83eb8b',
            sectionId: 'f11ddeb4-f076-431c-abce-70d8bc4b902c',
            className: 'Class 1',
            sectionName: 'A',
            studentCount: 1,
            classTeacherId: '1ecd0a19-5d2f-4c55-a926-4bb6e9c3787a',
            classTeacherName: 'Kamlesh Kumar',
          },
        ],
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ success: false, error: 'institutionId is required (or pass Teacher Bearer token)' }, null, 2),
  },
  {
    id: 'teacher-hw-assign-step2-subjects',
    title: 'Teacher Assign Homework — Step 2: Select Subject (with Teacher)',
    method: 'GET',
    path: '/api/teacher/homework/assign/subjects',
    description:
      'Step 2: Fetches subjects for the selected classId & sectionId with subjectId, subjectName, teacherId, and teacherName.',
    requestBody: JSON.stringify(
      {
        institutionId: 'a0875b6f-a3bd-4d73-8d8e-322adc930455',
        classId: 'c088ac3d-40a8-4fc8-8ad0-d8594f83eb8b',
        sectionId: 'f11ddeb4-f076-431c-abce-70d8bc4b902c',
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        classId: 'c088ac3d-40a8-4fc8-8ad0-d8594f83eb8b',
        sectionId: 'f11ddeb4-f076-431c-abce-70d8bc4b902c',
        count: 6,
        data: [
          {
            subjectId: 'subject-uuid',
            subjectName: 'Mathematics',
            teacherId: '1ecd0a19-5d2f-4c55-a926-4bb6e9c3787a',
            teacherName: 'Kamlesh Kumar',
          },
        ],
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ success: false, error: 'institutionId is required (or pass Teacher Bearer token)' }, null, 2),
  },
  {
    id: 'teacher-hw-assign-step3-tasks',
    title: 'Teacher Assign Homework — Step 3: Assigned Tasks List (by Subject)',
    method: 'GET',
    path: '/api/teacher/homework/assign/tasks',
    description:
      'Step 3: Lists assigned tasks for classId, sectionId, and subjectId with Active/Closed status, attachment, assignDate, submissionDate, and assignedStudentsCount.',
    requestBody: JSON.stringify(
      {
        institutionId: 'a0875b6f-a3bd-4d73-8d8e-322adc930455',
        classId: 'c088ac3d-40a8-4fc8-8ad0-d8594f83eb8b',
        sectionId: 'f11ddeb4-f076-431c-abce-70d8bc4b902c',
        subjectId: '',
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        academicYear: '2026-27',
        count: 1,
        data: [
          {
            id: 'homework-uuid',
            homeworkId: 'homework-uuid',
            title: 'Algebra: Linear Equations Exercise 4.2',
            status: 'Active',
            assignedBy: 'Kamlesh Kumar',
            assignDate: '2027-01-01',
            submissionDate: '2027-01-05',
            assignedStudentsCount: 1,
          },
        ],
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ success: false, error: 'institutionId is required (or pass Teacher Bearer token)' }, null, 2),
  },
  {
    id: 'teacher-hw-assign-step4-students',
    title: 'Teacher Assign Homework — Step 4: Assigned Students List',
    method: 'GET',
    path: '/api/teacher/homework/assign/students',
    description:
      'Step 4: Fetches students assigned to a homeworkId (or classId & sectionId) with search by student name, rollNo, or admissionNo.',
    requestBody: JSON.stringify(
      {
        institutionId: 'a0875b6f-a3bd-4d73-8d8e-322adc930455',
        classId: 'c088ac3d-40a8-4fc8-8ad0-d8594f83eb8b',
        sectionId: 'f11ddeb4-f076-431c-abce-70d8bc4b902c',
        homeworkId: '',
        search: '',
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        count: 1,
        data: [
          {
            id: '5cf9430c-78b6-4412-b467-1063cb2a9b1d',
            studentId: '5cf9430c-78b6-4412-b467-1063cb2a9b1d',
            name: 'Aman Yadav',
            rollNo: '01',
            admissionNo: 'ADM-1796490156676',
          },
        ],
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ success: false, error: 'Homework task not found' }, null, 2),
  },
  {
    id: 'teacher-hw-assign-step5-submit',
    title: 'Teacher Assign Homework — Step 5: Create / Submit Homework (Using IDs)',
    method: 'POST',
    path: '/api/teacher/homework/assign/submit',
    description:
      'Step 5: Creates a new homework task using institutionId, teacherId, classId, sectionId, subjectId, title, description, submissionDate, attachmentUrl, and assignTo (Entire Class | Specific Students + studentIds[]).',
    requestBody: JSON.stringify(
      {
        institutionId: 'a0875b6f-a3bd-4d73-8d8e-322adc930455',
        teacherId: '1ecd0a19-5d2f-4c55-a926-4bb6e9c3787a',
        classId: 'c088ac3d-40a8-4fc8-8ad0-d8594f83eb8b',
        sectionId: 'f11ddeb4-f076-431c-abce-70d8bc4b902c',
        subjectId: 'subject-uuid',
        title: 'Algebra: Linear Equations Exercise 4.2',
        description: 'Solve questions 1 to 15 from Chapter 4.',
        submissionDate: '05-01-2027',
        attachmentName: 'worksheet.pdf',
        attachmentUrl: 'https://academy-setu.vercel.app/uploads/worksheet.pdf',
        assignTo: 'Entire Class',
        studentIds: [],
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        message: 'Homework assigned successfully',
        data: {
          id: 'homework-uuid',
          homeworkId: 'homework-uuid',
          classId: 'c088ac3d-40a8-4fc8-8ad0-d8594f83eb8b',
          sectionId: 'f11ddeb4-f076-431c-abce-70d8bc4b902c',
          subjectId: 'subject-uuid',
          title: 'Algebra: Linear Equations Exercise 4.2',
          assignDate: '2027-01-01',
          submissionDate: '2027-01-05',
          assignTo: 'Entire Class',
        },
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ success: false, error: 'institutionId, classId, subjectId, and title are required' }, null, 2),
  },
  {
    id: 'teacher-hw-remark-step1-classes',
    title: 'Teacher Remark Homework — Step 1: Select Class & Section',
    method: 'GET',
    path: '/api/teacher/homework/remark/classes',
    description:
      'Step 1: Lists classes & sections with classId, sectionId, totalCount, completedCount, and pendingCount.',
    requestBody: JSON.stringify(
      {
        institutionId: 'a0875b6f-a3bd-4d73-8d8e-322adc930455',
        date: '2027-01-01',
        classId: '',
        sectionId: '',
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        date: '2027-01-01',
        count: 1,
        data: [
          {
            classId: 'c088ac3d-40a8-4fc8-8ad0-d8594f83eb8b',
            sectionId: 'f11ddeb4-f076-431c-abce-70d8bc4b902c',
            className: 'Class 1',
            sectionName: 'A',
            studentCount: 1,
            totalCount: 1,
            completedCount: 1,
            pendingCount: 0,
          },
        ],
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ success: false, error: 'institutionId is required (or pass Teacher Bearer token)' }, null, 2),
  },
  {
    id: 'teacher-hw-remark-step2-subjects',
    title: 'Teacher Remark Homework — Step 2: Select Subject',
    method: 'GET',
    path: '/api/teacher/homework/remark/subjects',
    description:
      'Step 2: Fetches subjects for classId & sectionId with subjectId, subjectName, teacherId, and teacherName.',
    requestBody: JSON.stringify(
      {
        institutionId: 'a0875b6f-a3bd-4d73-8d8e-322adc930455',
        classId: 'c088ac3d-40a8-4fc8-8ad0-d8594f83eb8b',
        sectionId: 'f11ddeb4-f076-431c-abce-70d8bc4b902c',
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        count: 6,
        data: [{ subjectId: 'subject-uuid', subjectName: 'Mathematics', teacherId: 'teacher-uuid', teacherName: 'Kamlesh Kumar' }],
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ success: false, error: 'institutionId is required (or pass Teacher Bearer token)' }, null, 2),
  },
  {
    id: 'teacher-hw-remark-step3-tasks',
    title: 'Teacher Remark Homework — Step 3: Select Task to Remark',
    method: 'GET',
    path: '/api/teacher/homework/remark/tasks',
    description:
      'Step 3: Lists tasks for classId, sectionId, and subjectId to select a homeworkId for remarking.',
    requestBody: JSON.stringify(
      {
        institutionId: 'a0875b6f-a3bd-4d73-8d8e-322adc930455',
        classId: 'c088ac3d-40a8-4fc8-8ad0-d8594f83eb8b',
        sectionId: 'f11ddeb4-f076-431c-abce-70d8bc4b902c',
        subjectId: '',
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        count: 1,
        data: [{ id: 'homework-uuid', homeworkId: 'homework-uuid', title: 'Algebra: Linear Equations Exercise 4.2', status: 'Active' }],
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ success: false, error: 'institutionId is required (or pass Teacher Bearer token)' }, null, 2),
  },
  {
    id: 'teacher-hw-remark-step4-students',
    title: 'Teacher Remark Homework — Step 4: Student Remark List (Filter & Search)',
    method: 'GET',
    path: '/api/teacher/homework/remark/students',
    description:
      'Step 4: Fetches students for a homeworkId with status filter (all | completed | not_completed | rescheduled | pending) and search by name/rollNo.',
    requestBody: JSON.stringify(
      {
        institutionId: 'a0875b6f-a3bd-4d73-8d8e-322adc930455',
        homeworkId: '015f1262-5c73-4d88-8ea4-de4fd10f25df',
        status: 'all',
        search: '',
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        summary: { totalStudents: 1, completedCount: 1, notCompletedCount: 0, rescheduledCount: 0, pendingCount: 0 },
        count: 1,
        data: [
          {
            id: '5cf9430c-78b6-4412-b467-1063cb2a9b1d',
            studentId: '5cf9430c-78b6-4412-b467-1063cb2a9b1d',
            name: 'Aman Yadav',
            rollNo: '01',
            status: 'Completed',
            rating: 5,
            review: 'Excellent work, all questions answered with clear steps.',
          },
        ],
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ success: false, error: 'homeworkId is required' }, null, 2),
  },
  {
    id: 'teacher-hw-remark-step5-submit',
    title: 'Teacher Remark Homework — Step 5: Save Single / Bulk Remark',
    method: 'POST',
    path: '/api/teacher/homework/remark/submit',
    description:
      'Step 5: Saves Complete (rating + review + attachmentUrl), Not Complete, or Reschedule (rescheduleDate + description) for one studentId, multiple studentIds[], or applyToAll.',
    requestBody: JSON.stringify(
      {
        institutionId: 'a0875b6f-a3bd-4d73-8d8e-322adc930455',
        teacherId: '1ecd0a19-5d2f-4c55-a926-4bb6e9c3787a',
        homeworkId: '015f1262-5c73-4d88-8ea4-de4fd10f25df',
        studentIds: ['5cf9430c-78b6-4412-b467-1063cb2a9b1d'],
        status: 'Completed',
        rating: 5,
        review: 'Excellent work, all questions answered with clear steps.',
        rescheduleDate: '',
        attachmentName: '',
        attachmentUrl: '',
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        message: 'Homework remark (Completed) saved for 1 student(s)',
        homeworkId: '015f1262-5c73-4d88-8ea4-de4fd10f25df',
        status: 'Completed',
        rating: 5,
        updatedCount: 1,
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ success: false, error: 'institutionId and homeworkId are required' }, null, 2),
  },
  {
    id: 'teacher-hw-assign',
    title: 'Teacher Homework — 1. Assign Homework',
    method: 'POST',
    path: '/api/teacher/homework/assign',
    description: 'Creates and assigns new homework to a class & section.',
    requestBody: JSON.stringify(
      {
        institutionId: 'inst-id',
        className: 'Class 1',
        sectionName: 'A',
        subject: 'Mathematics',
        title: 'Chapter 5 Exercise 5.2',
        description: 'Solve questions 1 to 10 in notebook.',
        homeworkDate: '2026-12-21',
        dueDate: '2026-12-22',
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        message: 'Homework assigned successfully',
        data: { id: 'hw-uuid', className: 'Class 1', sectionName: 'A', subject: 'Mathematics', title: 'Chapter 5 Exercise 5.2' },
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ success: false, error: 'institutionId, className, subject, and title are required' }, null, 2),
  },
  {
    id: 'teacher-hw-remark',
    title: 'Teacher Homework — 2. Remark Homework',
    method: 'POST',
    path: '/api/teacher/homework/remark',
    description: 'Submits or updates evaluation remark and status for a student homework.',
    requestBody: JSON.stringify(
      {
        institutionId: 'inst-id',
        homeworkId: 'hw-uuid',
        studentId: 'student-uuid',
        status: 'Completed',
        remark: 'Neat work',
        rating: 5,
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        message: 'Homework remark saved successfully',
        data: { id: 'remark-uuid', status: 'Completed', remark: 'Neat work', rating: 5 },
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ success: false, error: 'institutionId, homeworkId, and studentId are required' }, null, 2),
  },
  {
    id: 'teacher-hw-pending-assign-dates',
    title: 'Teacher Pending Assign Homework — Step 1: Missed Dates List',
    method: 'GET',
    path: '/api/teacher/homework/pending-assign/dates',
    description:
      'Step 1: Returns missed dates in a month (excluding Sundays) where homework has not yet been assigned to all classes.',
    requestBody: JSON.stringify(
      {
        institutionId: 'a0875b6f-a3bd-4d73-8d8e-322adc930455',
        month: '2026-12',
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        month: '2026-12',
        count: 1,
        data: [
          {
            date: '2026-12-31',
            monthName: 'December',
            day: '31',
            dayShort: 'Thu',
            displayDate: '31 December 2026 (Thu)',
            pendingClassesCount: 1,
          },
        ],
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ success: false, error: 'institutionId is required (or pass Teacher Bearer token)' }, null, 2),
  },
  {
    id: 'teacher-hw-pending-assign',
    title: 'Teacher Homework — 3. Pending Assign Homework',
    method: 'GET',
    path: '/api/teacher/homework/pending-assign',
    description: 'Lists classes & sections where homework has not yet been assigned for the given date.',
    requestBody: JSON.stringify({ institutionId: 'inst-id', date: '2026-12-21' }, null, 2),
    successResponse: JSON.stringify(
      { success: true, date: '2026-12-21', count: 1, data: [{ className: 'Class 1', sectionName: 'A', studentCount: 40 }] },
      null,
      2
    ),
    errorResponse: JSON.stringify({ success: false, error: 'institutionId query param is required' }, null, 2),
  },
  {
    id: 'teacher-hw-pending-remark-dates',
    title: 'Teacher Pending Remark Homework — Step 1: Pending Remark Dates',
    method: 'GET',
    path: '/api/teacher/homework/pending-remark/dates',
    description: 'Lists dates in the selected month that have assigned homework with pending student remarks.',
    requestBody: JSON.stringify({ institutionId: 'inst-id', month: '2026-12' }, null, 2),
    successResponse: JSON.stringify(
      {
        success: true,
        month: '2026-12',
        count: 1,
        data: [{ date: '2026-12-30', monthName: 'December', day: '30', dayShort: 'Wed', displayDate: '30 December 2026 (Wed)', pendingHomeworkCount: 1, pendingClassesCount: 1 }],
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ success: false, error: 'institutionId is required (or pass Teacher Bearer token)' }, null, 2),
  },
  {
    id: 'teacher-hw-pending-remark',
    title: 'Teacher Pending Remark Homework — Step 2: Pending Classes for Date',
    method: 'GET',
    path: '/api/teacher/homework/pending-remark',
    description: 'Lists classes/sections with unremarked homework on the selected date, with classId/sectionId filters and class teacher info.',
    requestBody: JSON.stringify({ institutionId: 'inst-id', date: '2026-12-30', classId: 'optional', sectionId: 'optional' }, null, 2),
    successResponse: JSON.stringify(
      {
        success: true,
        date: '2026-12-30',
        displayDate: '30 December 2026 (Wed)',
        count: 1,
        data: [{ classId: 'class-uuid', sectionId: 'section-uuid', className: 'Class 1', sectionName: 'A', studentCount: 40, classTeacherId: 'teacher-uuid', classTeacherName: 'Kamlesh Kumar', pendingHomeworkCount: 1, pendingRemarksCount: 40 }],
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ success: false, error: 'institutionId is required (or pass Teacher Bearer token)' }, null, 2),
  },
  {
    id: 'teacher-hw-report',
    title: 'Teacher Homework Report — Step 1: Class-wise Summary',
    method: 'GET',
    path: '/api/teacher/homework/report',
    description: 'Returns class-wise homework report with assigned, completed, not completed, rescheduled, and pending counts, filterable by date, classId, and sectionId.',
    requestBody: JSON.stringify({ institutionId: 'inst-id', date: '2026-12-30', classId: 'optional', sectionId: 'optional' }, null, 2),
    successResponse: JSON.stringify(
      {
        success: true,
        date: '2026-12-30',
        summary: { totalAssigned: 1, totalRemarks: 1, completedCount: 1, notCompletedCount: 0, rescheduledCount: 0, completionRate: 100 },
        count: 1,
        data: [{ classId: 'class-uuid', sectionId: 'section-uuid', className: 'Class 1', sectionName: 'A', classTeacherId: 'teacher-uuid', classTeacherName: 'Kamlesh Kumar', studentCount: 40, assignedCount: 40, completedCount: 28, notCompletedCount: 8, rescheduledCount: 4, pendingCount: 0 }],
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ success: false, error: 'institutionId is required (or pass Teacher Bearer token)' }, null, 2),
  },
  {
    id: 'teacher-hw-report-tasks',
    title: 'Teacher Homework Report — Step 3: Tasks with Counts',
    method: 'GET',
    path: '/api/teacher/homework/report/tasks',
    description: 'Returns subject homework tasks with per-task completed, not completed, pending, and rescheduled counts.',
    requestBody: JSON.stringify({ institutionId: 'inst-id', classId: 'class-uuid', sectionId: 'section-uuid', subjectId: 'subject-uuid', date: 'optional' }, null, 2),
    successResponse: JSON.stringify(
      {
        success: true,
        count: 1,
        data: [{ homeworkId: 'hw-uuid', title: 'Exercise 4.2', assignedBy: 'Kamlesh Kumar', assignDate: '2026-12-30', submissionDate: '2027-01-05', status: 'Active', studentCount: 40, completedCount: 28, notCompletedCount: 8, rescheduledCount: 4, pendingCount: 0 }],
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ success: false, error: 'institutionId is required (or pass Teacher Bearer token)' }, null, 2),
  },
  {
    id: 'teacher-hw-report-students',
    title: 'Teacher Homework Report — Step 4: Student-wise Report',
    method: 'GET',
    path: '/api/teacher/homework/report/students',
    description: 'Returns student-wise status and remarks for a homework task, with search (name/rollNo) and status filters.',
    requestBody: JSON.stringify({ institutionId: 'inst-id', homeworkId: 'hw-uuid', search: 'optional', status: 'All | Completed | Not Completed | Rescheduled | Pending' }, null, 2),
    successResponse: JSON.stringify(
      {
        success: true,
        summary: { totalStudents: 1, completedCount: 1, notCompletedCount: 0, rescheduledCount: 0, pendingCount: 0 },
        count: 1,
        data: [{ studentId: 'stu-uuid', name: 'Aman Yadav', rollNo: '01', admissionNo: 'ADM-123', status: 'Completed', review: 'Excellent work!' }],
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ success: false, error: 'homeworkId is required' }, null, 2),
  },
  {
    id: 'teacher-marksheet-examinations',
    title: 'Teacher Generate Marksheet — Step 0: Examinations List',
    method: 'GET',
    path: '/api/teacher/marksheet/examinations',
    description: 'Lists examinations for the institution (auto-seeds default exams if none exist).',
    requestBody: JSON.stringify({ institutionId: 'inst-id', session: 'optional' }, null, 2),
    successResponse: JSON.stringify(
      { success: true, count: 1, data: [{ examinationId: 'exam-uuid', name: 'Term 1 Exam (2026-27)', session: '2026-27', examType: 'Term', maxMarks: 100, passingMarks: 33 }] },
      null,
      2
    ),
    errorResponse: JSON.stringify({ success: false, error: 'institutionId is required' }, null, 2),
  },
  {
    id: 'teacher-marksheet-overview',
    title: 'Teacher Generate Marksheet — Step 1: Class & Section Overview',
    method: 'GET',
    path: '/api/teacher/marksheet',
    description: 'Returns examinations dropdown, summary counts, and class/section marksheet generation progress.',
    requestBody: JSON.stringify({ institutionId: 'inst-id', examinationId: 'optional', classId: 'optional', sectionId: 'optional' }, null, 2),
    successResponse: JSON.stringify(
      {
        success: true,
        summary: { totalClasses: 1, totalStudents: 42, generatedSubjectsCount: 5, pendingSubjectsCount: 1 },
        count: 1,
        data: [{ classId: 'class-uuid', sectionId: 'section-uuid', className: 'Class 1', sectionName: 'A', classTeacherName: 'Kamlesh Kumar', studentCount: 42, totalSubjects: 6, generatedSubjects: 5, pendingSubjects: 1, progressPercent: 83, status: 'Pending' }],
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ success: false, error: 'institutionId is required' }, null, 2),
  },
  {
    id: 'teacher-marksheet-streams',
    title: 'Teacher Generate Marksheet — Step 2: Select Stream / Department',
    method: 'GET',
    path: '/api/teacher/marksheet/streams',
    description: 'Returns stream/department breakdown and subject marksheet generation progress for a class & section.',
    requestBody: JSON.stringify({ institutionId: 'inst-id', examinationId: 'exam-uuid', classId: 'class-uuid', sectionId: 'section-uuid' }, null, 2),
    successResponse: JSON.stringify(
      {
        success: true,
        count: 1,
        data: [{ id: 'general', code: 'GEN', name: 'General / All Subjects', totalSubjects: 6, enrolledStudents: 42, subjects: ['Mathematics', 'Science'], generatedSubjects: 5, pendingSubjects: 1, progressPercent: 83 }],
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ success: false, error: 'classId is required' }, null, 2),
  },
  {
    id: 'teacher-marksheet-subjects',
    title: 'Teacher Generate Marksheet — Step 3: Subject Marksheets & Status',
    method: 'GET',
    path: '/api/teacher/marksheet/subjects',
    description: 'Lists subjects with MM, PM, marks entered count, class average %, highest marks, and Generated/Pending filter.',
    requestBody: JSON.stringify({ institutionId: 'inst-id', examinationId: 'exam-uuid', classId: 'class-uuid', sectionId: 'section-uuid', status: 'All | Generated | Pending' }, null, 2),
    successResponse: JSON.stringify(
      {
        success: true,
        counts: { allCount: 6, generatedCount: 3, pendingCount: 3 },
        count: 1,
        data: [{ subjectId: 'sub-uuid', subjectName: 'Mathematics', teacherName: 'Kamlesh Kumar', maxMarks: 100, passingMarks: 33, totalStudents: 42, marksEnteredCount: 42, classAvgPercent: 76.5, highestMarks: 98, progressPercent: 100, status: 'Generated' }],
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ success: false, error: 'classId is required' }, null, 2),
  },
  {
    id: 'teacher-marksheet-students',
    title: 'Teacher Generate Marksheet — Step 4: Student Marks List',
    method: 'GET',
    path: '/api/teacher/marksheet/students',
    description: 'Returns students in the class/section with their max marks and obtained marks for entry or editing, searchable by name or roll number.',
    requestBody: JSON.stringify({ institutionId: 'inst-id', examinationId: 'exam-uuid', classId: 'class-uuid', sectionId: 'section-uuid', subjectId: 'sub-uuid', search: 'optional' }, null, 2),
    successResponse: JSON.stringify(
      {
        success: true,
        count: 1,
        data: [{ studentId: 'stu-uuid', rollNo: '01', name: 'Aman Yadav', admissionNo: 'ADM-123', maxMarks: 100, obtainedMarks: 88, isGenerated: true }],
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ success: false, error: 'classId and subjectId are required' }, null, 2),
  },
  {
    id: 'teacher-marksheet-submit',
    title: 'Teacher Generate Marksheet — Step 5: Save & Generate Marksheet',
    method: 'POST',
    path: '/api/teacher/marksheet/submit',
    description: 'Saves/updates student marks for the exam & subject and syncs generated marksheets to student_marksheets for the Student App.',
    requestBody: JSON.stringify(
      {
        institutionId: 'inst-id',
        examinationId: 'exam-uuid',
        classId: 'class-uuid',
        sectionId: 'section-uuid',
        subjectId: 'sub-uuid',
        maxMarks: 100,
        passingMarks: 33,
        marks: [{ studentId: 'stu-uuid', obtainedMarks: 88 }],
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      { success: true, message: 'Marksheet generated for 1 student(s)', savedCount: 1, classAvgPercent: 88, highestMarks: 88 },
      null,
      2
    ),
    errorResponse: JSON.stringify({ success: false, error: 'institutionId, examinationId, and marks[] are required' }, null, 2),
  },
  {
    id: 'teacher-offline-test-classes',
    title: 'Teacher Offline Test — Step 1: Select Class & Section',
    method: 'GET',
    path: '/api/teacher/offline-test/classes',
    description: 'Returns summary (classes, scheduled, pending marks) and class/section cards with IDs, room, teacher, boys/girls counts, and scheduled/pending test counts.',
    requestBody: JSON.stringify({ institutionId: 'a0875b6f-a3bd-4d73-8d8e-322adc930455', classId: 'optional', sectionId: 'optional' }, null, 2),
    successResponse: JSON.stringify(
      {
        success: true,
        summary: { totalClasses: 1, totalScheduled: 1, totalPendingMarks: 1 },
        count: 1,
        data: [{ classId: 'class-uuid', sectionId: 'section-uuid', className: 'Class 1', sectionName: 'A', room: 'Room 101', classTeacherId: 'teacher-uuid', classTeacherName: 'Kamlesh Kumar', totalStudents: 42, boysCount: 22, girlsCount: 20, scheduledCount: 1, pendingMarksCount: 1 }],
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ success: false, error: 'institutionId is required (or pass Teacher Bearer token)' }, null, 2),
  },
  {
    id: 'teacher-offline-test-subjects',
    title: 'Teacher Offline Test — Step 2: Select Subject',
    method: 'GET',
    path: '/api/teacher/offline-test/subjects',
    description: 'Returns subjects for the selected classId & sectionId with subjectId, subjectCode, teacherId, teacherName, testsCount, and pendingMarksCount (searchable by subject or code).',
    requestBody: JSON.stringify({ institutionId: 'a0875b6f-a3bd-4d73-8d8e-322adc930455', classId: 'c088ac3d-40a8-4fc8-8ad0-d8594f83eb8b', sectionId: 'f11ddeb4-f076-431c-abce-70d8bc4b902c', search: 'optional' }, null, 2),
    successResponse: JSON.stringify(
      {
        success: true,
        count: 1,
        data: [{ subjectId: 'sub-uuid', subjectName: 'Mathematics', subjectCode: 'MATH-101', teacherId: 'teacher-uuid', teacherName: 'Ashok Kumar', testsCount: 3, pendingMarksCount: 1 }],
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ success: false, error: 'classId (and sectionId) are required' }, null, 2),
  },
  {
    id: 'teacher-offline-test-list',
    title: 'Teacher Offline Test — Step 3: Scheduled Tests List',
    method: 'GET',
    path: '/api/teacher/offline-test/tests',
    description: 'Lists scheduled offline tests for classId, sectionId, and subjectId with filter counts (All, Marks Pending, Result Declared, Upcoming).',
    requestBody: JSON.stringify({ institutionId: 'a0875b6f-a3bd-4d73-8d8e-322adc930455', classId: 'c088ac3d-40a8-4fc8-8ad0-d8594f83eb8b', sectionId: 'f11ddeb4-f076-431c-abce-70d8bc4b902c', subjectId: '60d5d797-b1ab-4ef4-8786-02762b4e76e7', status: 'All | Marks Pending | Results Out | Upcoming' }, null, 2),
    successResponse: JSON.stringify(
      {
        success: true,
        counts: { allCount: 1, marksPendingCount: 0, resultsOutCount: 0, upcomingCount: 1 },
        count: 1,
        data: [{ testId: 'test-uuid', classId: 'class-uuid', sectionId: 'section-uuid', subjectId: 'sub-uuid', title: 'Unit Test 2', examDate: '2027-01-04', displayDate: '04 Jan, 2027', startTime: '09:30 AM', endTime: '11:00 AM', maxMarks: 50, passMarks: 18, room: 'Room 101', invigilatorName: 'Kamlesh Kumar', status: 'Upcoming' }],
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ success: false, error: 'institutionId is required' }, null, 2),
  },
  {
    id: 'teacher-offline-test-create',
    title: 'Teacher Offline Test — Step 4: Create & Schedule Offline Test',
    method: 'POST',
    path: '/api/teacher/offline-test/tests',
    description: 'Creates and schedules a new offline test using classId, sectionId, subjectId, teacherId, date, timings, max/pass marks, room, invigilator, syllabus, and question paper attachment.',
    requestBody: JSON.stringify(
      {
        institutionId: 'a0875b6f-a3bd-4d73-8d8e-322adc930455',
        teacherId: '1ecd0a19-5d2f-4c55-a926-4bb6e9c3787a',
        classId: 'c088ac3d-40a8-4fc8-8ad0-d8594f83eb8b',
        sectionId: 'f11ddeb4-f076-431c-abce-70d8bc4b902c',
        subjectId: '60d5d797-b1ab-4ef4-8786-02762b4e76e7',
        title: 'Unit Test 2 - Trigonometry & Algebra',
        examDate: '2027-01-04',
        startTime: '09:30 AM',
        endTime: '11:00 AM',
        maxMarks: 50,
        passMarks: 18,
        room: 'Room 101',
        invigilatorName: 'Kamlesh Kumar',
        syllabus: 'Chapters 1 to 4',
        questionPaperName: '',
        questionPaperUrl: '',
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      { success: true, message: 'Offline test scheduled successfully', data: { testId: 'test-uuid', title: 'Unit Test 2 - Trigonometry & Algebra', status: 'Upcoming' } },
      null,
      2
    ),
    errorResponse: JSON.stringify({ success: false, error: 'institutionId, title, and examDate (YYYY-MM-DD) are required' }, null, 2),
  },
  {
    id: 'teacher-offline-test-update',
    title: 'Teacher Offline Test — Step 5: Edit Offline Test',
    method: 'PATCH',
    path: '/api/teacher/offline-test/tests/[id]',
    description: 'Updates an existing scheduled offline test by testId.',
    requestBody: JSON.stringify({ title: 'Unit Test 2 (Updated)', maxMarks: 60, passMarks: 20, room: 'Room 102' }, null, 2),
    successResponse: JSON.stringify({ success: true, message: 'Offline test updated successfully', data: { testId: 'test-uuid' } }, null, 2),
    errorResponse: JSON.stringify({ success: false, error: 'Offline test not found' }, null, 2),
  },
  {
    id: 'teacher-offline-test-delete',
    title: 'Teacher Offline Test — Step 6: Delete Offline Test',
    method: 'DELETE',
    path: '/api/teacher/offline-test/tests/[id]',
    description: 'Deletes a scheduled offline test by testId.',
    requestBody: JSON.stringify({}, null, 2),
    successResponse: JSON.stringify({ success: true, message: 'Offline test deleted successfully', testId: 'test-uuid' }, null, 2),
    errorResponse: JSON.stringify({ success: false, error: 'Offline test not found' }, null, 2),
  },
  {
    id: 'teacher-attendance-manual-classes',
    title: 'Teacher Manual Attendance — Step 1: Class & Section Summary',
    method: 'GET',
    path: '/api/teacher/attendance/manual/classes',
    description:
      'Step 1: Returns class & section cards with classId, sectionId, totalStudents, presentCount, absentCount, leaveCount, notMarkedCount, and markedBy for a date.',
    requestBody: JSON.stringify(
      {
        institutionId: 'a0875b6f-a3bd-4d73-8d8e-322adc930455',
        date: '2027-01-01',
        classId: '',
        sectionId: '',
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        date: '2027-01-01',
        summary: { totalClasses: 1, markedClasses: 1, notMarkedClasses: 0 },
        count: 1,
        data: [
          {
            classId: 'c088ac3d-40a8-4fc8-8ad0-d8594f83eb8b',
            sectionId: 'f11ddeb4-f076-431c-abce-70d8bc4b902c',
            className: 'Class 1',
            sectionName: 'A',
            totalStudents: 1,
            presentCount: 1,
            absentCount: 0,
            leaveCount: 0,
            notMarkedCount: 0,
            isMarked: true,
            markedBy: 'Kamlesh Kumar',
          },
        ],
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ success: false, error: 'institutionId is required (or pass Teacher Bearer token)' }, null, 2),
  },
  {
    id: 'teacher-attendance-manual-students',
    title: 'Teacher Manual Attendance — Step 2: Student List (with Search & Status Filter)',
    method: 'GET',
    path: '/api/teacher/attendance/manual/students',
    description:
      'Step 2: Fetches students for a selected classId & sectionId with status counts, statusCode (P/A/L), mobile (for Call button), status filter (all | present | absent | leave), and search.',
    requestBody: JSON.stringify(
      {
        institutionId: 'a0875b6f-a3bd-4d73-8d8e-322adc930455',
        classId: 'c088ac3d-40a8-4fc8-8ad0-d8594f83eb8b',
        sectionId: 'f11ddeb4-f076-431c-abce-70d8bc4b902c',
        date: '2027-01-01',
        status: 'all',
        search: '',
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        date: '2027-01-01',
        classId: 'c088ac3d-40a8-4fc8-8ad0-d8594f83eb8b',
        sectionId: 'f11ddeb4-f076-431c-abce-70d8bc4b902c',
        className: 'Class 1',
        sectionName: 'A',
        summary: { totalStudents: 1, presentCount: 1, absentCount: 0, leaveCount: 0, notMarkedCount: 0 },
        count: 1,
        data: [
          {
            id: '5cf9430c-78b6-4412-b467-1063cb2a9b1d',
            studentId: '5cf9430c-78b6-4412-b467-1063cb2a9b1d',
            name: 'Aman Yadav',
            gender: 'Male',
            rollNo: '01',
            admissionNo: 'ADM-1796490156676',
            mobile: '9876543210',
            status: 'Present',
            statusCode: 'P',
            markedBy: 'Kamlesh Kumar',
          },
        ],
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ success: false, error: 'classId is required' }, null, 2),
  },
  {
    id: 'teacher-attendance-manual-submit',
    title: 'Teacher Manual Attendance — Step 3: Submit / Confirm Attendance',
    method: 'POST',
    path: '/api/teacher/attendance/manual/submit',
    description:
      'Step 3: Submits Present/Absent/Leave (P/A/L) attendance using institutionId, teacherId, classId, sectionId, and studentId records.',
    requestBody: JSON.stringify(
      {
        institutionId: 'a0875b6f-a3bd-4d73-8d8e-322adc930455',
        teacherId: '1ecd0a19-5d2f-4c55-a926-4bb6e9c3787a',
        classId: 'c088ac3d-40a8-4fc8-8ad0-d8594f83eb8b',
        sectionId: 'f11ddeb4-f076-431c-abce-70d8bc4b902c',
        date: '2027-01-01',
        records: [
          { studentId: '5cf9430c-78b6-4412-b467-1063cb2a9b1d', status: 'Present', remark: '' },
        ],
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        message: 'Manual attendance submitted for 1 student(s)',
        date: '2027-01-01',
        classId: 'c088ac3d-40a8-4fc8-8ad0-d8594f83eb8b',
        sectionId: 'f11ddeb4-f076-431c-abce-70d8bc4b902c',
        markedBy: 'Kamlesh Kumar',
        summary: { totalSubmitted: 1, presentCount: 1, absentCount: 0, leaveCount: 0 },
      },
      null,
      2
    ),
    errorResponse: JSON.stringify(
      { success: false, error: 'institutionId, classId, and non-empty records[] (with studentId and status) are required' },
      null,
      2
    ),
  },
  {
    id: 'teacher-attendance-pending-dates',
    title: 'Teacher Pending Attendance — Step 1: Missed Attendance Dates',
    method: 'GET',
    path: '/api/teacher/attendance/pending/dates',
    description: 'Lists dates in the selected month (excluding Sundays and future dates) where one or more classes have unmarked student attendance.',
    requestBody: JSON.stringify({ institutionId: 'a0875b6f-a3bd-4d73-8d8e-322adc930455', month: '2026-12' }, null, 2),
    successResponse: JSON.stringify(
      {
        success: true,
        month: '2026-12',
        count: 1,
        data: [{ date: '2026-12-30', monthName: 'December', day: '30', dayShort: 'Wed', displayDate: '30 December 2026 (Wed)', pendingClassesCount: 1 }],
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ success: false, error: 'institutionId is required (or pass Teacher Bearer token)' }, null, 2),
  },
  {
    id: 'teacher-attendance-pending-classes',
    title: 'Teacher Pending Attendance — Step 2: Pending Classes for Date',
    method: 'GET',
    path: '/api/teacher/attendance/pending/classes',
    description: 'Lists classes/sections with unmarked attendance for the selected missed date, with classId/sectionId filters and Present/Absent/Leave counts.',
    requestBody: JSON.stringify({ institutionId: 'a0875b6f-a3bd-4d73-8d8e-322adc930455', date: '2026-12-30', classId: 'optional', sectionId: 'optional' }, null, 2),
    successResponse: JSON.stringify(
      {
        success: true,
        date: '2026-12-30',
        displayDate: '30 December 2026 (Wed)',
        count: 1,
        data: [{ classId: 'class-uuid', sectionId: 'section-uuid', className: 'Class 1', sectionName: 'A', totalStudents: 40, presentCount: 0, absentCount: 0, leaveCount: 0, notMarkedCount: 40, markedBy: '' }],
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ success: false, error: 'institutionId is required (or pass Teacher Bearer token)' }, null, 2),
  },
  {
    id: 'teacher-attendance-pending-students',
    title: 'Teacher Pending Attendance — Step 3: Students List for Missed Date',
    method: 'GET',
    path: '/api/teacher/attendance/pending/students',
    description: 'Lists students of the selected class/section for the missed date with P/A/L status, search, status filter, and contact info.',
    requestBody: JSON.stringify({ institutionId: 'a0875b6f-a3bd-4d73-8d8e-322adc930455', date: '2026-12-30', classId: 'class-uuid', sectionId: 'section-uuid', search: 'optional', status: 'all' }, null, 2),
    successResponse: JSON.stringify(
      { success: true, count: 1, data: [{ studentId: 'stu-uuid', name: 'Aman Yadav', rollNo: '01', admissionNo: 'ADM-123', status: 'Not Marked', statusCode: null }] },
      null,
      2
    ),
    errorResponse: JSON.stringify({ success: false, error: 'classId is required' }, null, 2),
  },
  {
    id: 'teacher-attendance-pending-submit',
    title: 'Teacher Pending Attendance — Step 4: Submit / Confirm Missed Attendance',
    method: 'POST',
    path: '/api/teacher/attendance/pending/submit',
    description: 'Submits Present/Absent/Leave (P/A/L) attendance for the missed date and clears that class from pending attendance.',
    requestBody: JSON.stringify(
      {
        institutionId: 'a0875b6f-a3bd-4d73-8d8e-322adc930455',
        teacherId: '1ecd0a19-5d2f-4c55-a926-4bb6e9c3787a',
        classId: 'c088ac3d-40a8-4fc8-8ad0-d8594f83eb8b',
        sectionId: 'f11ddeb4-f076-431c-abce-70d8bc4b902c',
        date: '2026-12-30',
        records: [{ studentId: '5cf9430c-78b6-4412-b467-1063cb2a9b1d', status: 'Present' }],
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      { success: true, message: 'Manual attendance submitted for 1 student(s)', date: '2026-12-30', summary: { totalSubmitted: 1, presentCount: 1, absentCount: 0, leaveCount: 0 } },
      null,
      2
    ),
    errorResponse: JSON.stringify({ success: false, error: 'institutionId, classId, and non-empty records[] are required' }, null, 2),
  },
  {
    id: 'teacher-attendance-get',
    title: 'Teacher Manual Attendance — Get Class & Student Status',
    method: 'GET',
    path: '/api/teacher/attendance/student',
    description:
      'Fetches class-wise Present/Absent/Leave counts and student list for a given date, className, and sectionName.',
    requestBody: JSON.stringify(
      {
        institutionId: 'inst-id',
        date: '2026-12-20',
        className: 'All Classes',
        sectionName: 'All Sections',
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        date: '2026-12-20',
        summary: { totalClasses: 4, markedClasses: 1, notMarkedClasses: 3 },
        classes: [{ className: 'Class V', sectionName: 'A', totalStudents: 40, presentCount: 35, absentCount: 3, leaveCount: 2, isMarked: true }],
        students: [],
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ success: false, error: 'institutionId is required (or pass Teacher Bearer token)' }, null, 2),
  },
  {
    id: 'teacher-attendance-post',
    title: 'Teacher Manual Attendance — Mark Attendance',
    method: 'POST',
    path: '/api/teacher/attendance/student',
    description: 'Marks or updates Present/Absent/Leave attendance in bulk for a class & section.',
    requestBody: JSON.stringify(
      {
        institutionId: 'inst-id',
        date: '2026-12-20',
        className: 'Class V',
        sectionName: 'A',
        markedBy: 'Ashok Kumar',
        records: [
          { studentId: 'student-uuid', status: 'Present', remark: '' },
        ],
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      { success: true, message: 'Attendance marked for 1 student(s)', date: '2026-12-20', className: 'Class V', sectionName: 'A' },
      null,
      2
    ),
    errorResponse: JSON.stringify({ success: false, error: 'institutionId, className, and non-empty records array are required' }, null, 2),
  },
  {
    id: 'teacher-lesson-plans-list',
    title: 'Teacher Lesson Plans — List Plans',
    method: 'GET',
    path: '/api/teacher/lesson-plans',
    description: 'Fetches lesson plans filtered by date, className, section, subject, or search.',
    requestBody: JSON.stringify(
      { date: '', className: 'Class 1', section: 'A', subject: '', search: '' },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        count: 1,
        data: [{ id: 'lp-uuid', className: 'Class 1', section: 'A', subject: 'Mathematics', title: 'Fractions & Decimals', methodology: 'Visual Aids', progress: 0 }],
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ success: false, error: 'Internal server error' }, null, 2),
  },
  {
    id: 'teacher-lesson-plans-create',
    title: 'Teacher Lesson Plans — Create Plan',
    method: 'POST',
    path: '/api/teacher/lesson-plans',
    description:
      'Creates a new lesson plan with Subject, Book, Title, Subj Title/Topic (subtitle), Attachment URL, Methodology, Description, and Milestones (topicDetails, fromDate, toDate).',
    requestBody: JSON.stringify(
      {
        institutionId: 'a0875b6f-a3bd-4d73-8d8e-322adc930455',
        classId: 'c088ac3d-40a8-4fc8-8ad0-d8594f83eb8b',
        sectionId: 'f11ddeb4-f076-431c-abce-70d8bc4b902c',
        className: 'Class 1',
        section: 'A',
        subject: 'Mathematics',
        book: 'NCERT Mathematics Class 1',
        title: 'Fractions & Decimals',
        subtitle: 'Understanding Half and Quarter',
        methodology: 'Interactive Lecture',
        description: 'Introduction to fractions with visual examples.',
        attachmentName: 'fractions_notes.pdf',
        attachmentUrl: 'https://academy-setu.vercel.app/uploads/fractions_notes.pdf',
        date: '2026-12-20',
        milestones: [
          {
            topicDetails: 'Visual Introduction to Fractions',
            fromDate: '2026-12-20',
            toDate: '2026-12-22',
          },
          {
            topicDetails: 'Decimal Conversion Practice',
            fromDate: '2026-12-23',
            toDate: '2026-12-26',
          },
        ],
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        message: 'Lesson plan created successfully',
        data: {
          id: 'lp-uuid',
          className: 'Class 1',
          section: 'A',
          subject: 'Mathematics',
          book: 'NCERT Mathematics Class 1',
          title: 'Fractions & Decimals',
          subtitle: 'Understanding Half and Quarter',
          attachmentUrl: 'https://academy-setu.vercel.app/uploads/fractions_notes.pdf',
          totalMilestones: 2,
          milestones: [
            { id: 1, topicDetails: 'Visual Introduction to Fractions', fromDate: '2026-12-20', toDate: '2026-12-22', completed: false },
          ],
        },
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ success: false, error: 'className (or classId), subject (or subjectId), and title are required' }, null, 2),
  },
  {
    id: 'teacher-timetable-get',
    title: 'Teacher Timetable — Get Class Schedule',
    method: 'GET',
    path: '/api/teacher/timetable',
    description: 'Fetches class & section timetable for a given date or dayOfWeek.',
    requestBody: JSON.stringify(
      { institutionId: 'inst-id', className: 'Class 1', section: 'A', date: '2026-12-21' },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        dayOfWeek: 'Monday',
        count: 1,
        data: [
          {
            id: 'tt-uuid',
            className: 'Class 1',
            section: 'A',
            dayOfWeek: 'Monday',
            isWeeklyOff: false,
            periods: [
              { startTime: '09:00 AM', endTime: '09:45 AM', subject: 'English', teacherName: 'Kamlesh Kumar', isLunchBreak: false },
              { startTime: '10:30 AM', endTime: '11:15 AM', subject: 'Lunch Break', teacherName: '', isLunchBreak: true },
            ],
          },
        ],
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ success: false, error: 'institutionId is required (or pass Teacher Bearer token)' }, null, 2),
  },
  {
    id: 'teacher-attendance-report',
    title: 'Teacher Attendance Report — Class Summary & Student Logs',
    method: 'GET',
    path: '/api/teacher/attendance/report',
    description:
      'Step 1: Returns class-wise Present/Absent/Leave counts for a date. Step 2: Pass className & sectionName to get student-level attendance status & markedBy.',
    requestBody: JSON.stringify(
      {
        institutionId: 'inst-id',
        date: '2026-12-20',
        className: 'Class V',
        sectionName: 'A',
        status: 'all',
        search: '',
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        date: '2026-12-20',
        classes: [{ className: 'Class V', sectionName: 'A', totalStudents: 40, presentCount: 30, absentCount: 8, leaveCount: 2 }],
        students: [
          {
            id: 'student-uuid',
            name: 'Abhi Kumar',
            gender: 'Male',
            rollNo: 17,
            admissionNo: '12456',
            contact: '9999999999',
            status: 'Present',
            markedBy: 'QR Scanner',
          },
        ],
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ success: false, error: 'institutionId is required (or pass Teacher Bearer token)' }, null, 2),
  },
  {
    id: 'teacher-attendance-my',
    title: 'Teacher My Attendance — Monthly Calendar & Daily Logs',
    method: 'GET',
    path: '/api/teacher/attendance/my',
    description:
      'Fetches the teacher monthly attendance summary (Present, Absent, Leave, Half Day, Holidays), full month calendar grid, and selected date punch-in/out card.',
    requestBody: JSON.stringify(
      {
        teacherId: '1ecd0a19-5d2f-4c55-a926-4bb6e9c3787a',
        session: '2026-27',
        month: '2026-12',
        date: '2026-12-24',
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        teacherId: 'teacher-uuid',
        session: '2026-27',
        month: '2026-12',
        monthLabel: 'Dec 2026',
        totalDays: 31,
        summary: { present: 21, absent: 3, leave: 1, halfDay: 0, holidays: 5, totalDays: 31 },
        selectedDay: {
          date: '2026-12-24',
          displayDate: '24 December, 2026',
          status: 'Present',
          statusLabel: 'Present · On Time',
          punchInTime: '08:42 AM',
          punchOutTime: '04:35 PM',
          isOnTime: true,
        },
        calendar: [],
        records: [],
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ success: false, error: 'Teacher Bearer token (or teacherId query param) is required' }, null, 2),
  },
  {
    id: 'teacher-attendance-my-mark',
    title: 'Teacher My Attendance — Mark Manual Attendance',
    method: 'POST',
    path: '/api/teacher/attendance/my',
    description:
      'Marks or updates the logged-in teacher own attendance (Present, Absent, Leave, Half Day) with punch-in/out times.',
    requestBody: JSON.stringify(
      {
        teacherId: '1ecd0a19-5d2f-4c55-a926-4bb6e9c3787a',
        date: '2027-01-02',
        status: 'Present',
        punchInTime: '08:42 AM',
        punchOutTime: '04:35 PM',
        verificationMode: 'Manual',
        remark: 'On time',
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        message: 'Teacher attendance marked successfully',
        data: { teacherId: 'teacher-uuid', date: '2027-01-02', displayDate: '2 January, 2027', status: 'Present', punchInTime: '08:42 AM', punchOutTime: '04:35 PM' },
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ success: false, error: 'teacherId (or Teacher Bearer token) is required' }, null, 2),
  },
  {
    id: 'teacher-leave-get',
    title: 'Teacher Leave — My Leaves & Allocated Quota',
    method: 'GET',
    path: '/api/teacher/leave',
    description:
      'Fetches the teacher allocated leave quotas (CL, ML, HDL, SL, EL) and leave application history.',
    requestBody: JSON.stringify(
      { teacherId: 'teacher-uuid', institutionId: 'inst-id', status: 'all' },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        quotaSummary: {
          totalAllowed: 60,
          totalRemaining: 59,
          quotas: [{ code: 'CL', name: 'Casual Leave', allowed: 12, used: 1, remaining: 11 }],
        },
        count: 1,
        history: [{ id: 'leave-uuid', leaveType: 'Casual Leave', fromDate: '2026-12-21', toDate: '2026-12-21', durationDays: 1, status: 'Pending' }],
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ success: false, error: 'Teacher Bearer token (or teacherId & institutionId) is required' }, null, 2),
  },
  {
    id: 'teacher-leave-apply',
    title: 'Teacher Leave — Apply Leave',
    method: 'POST',
    path: '/api/teacher/leave',
    description: 'Submits a single-day or multi-day leave application with optional supporting document.',
    requestBody: JSON.stringify(
      {
        teacherId: 'teacher-uuid',
        institutionId: 'inst-id',
        leaveType: 'Casual Leave',
        fromDate: '2026-12-21',
        toDate: '2026-12-22',
        reason: 'Urgent personal work in hometown.',
        attachmentName: '',
        attachmentUrl: '',
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        message: 'Leave application submitted successfully',
        data: { id: 'leave-uuid', leaveType: 'Casual Leave', fromDate: '2026-12-21', toDate: '2026-12-22', durationDays: 2, status: 'Pending' },
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ success: false, error: 'teacherId, institutionId, leaveType, and fromDate are required' }, null, 2),
  },
  {
    id: 'teacher-payment-verification-get',
    title: 'Teacher Payment Verification — Cash & Online Manual Queue',
    method: 'GET',
    path: '/api/teacher/payment-verification',
    description:
      'Checks if the teacher is an authorized Cash Receiver or Bank Verifier and returns pending/verified Online Manual and Cash Payment queues.',
    requestBody: JSON.stringify({ teacherId: 'teacher-uuid', institutionId: 'inst-id' }, null, 2),
    successResponse: JSON.stringify(
      {
        success: true,
        permissions: { isCashReceiver: true, isBankVerifier: true, assignedBankName: 'Punjab National Bank' },
        summary: { availableAmount: 12000, verifiedAmount: 20000, totalAmount: 32000 },
        onlineManualQueue: [],
        cashQueue: [],
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ success: false, error: 'Teacher Bearer token (or teacherId & institutionId) is required' }, null, 2),
  },
  {
    id: 'teacher-payment-verification-post',
    title: 'Teacher Payment Verification — Verify & Submit',
    method: 'POST',
    path: '/api/teacher/payment-verification',
    description: 'Verifies an Online Manual or Cash payment from the queue.',
    requestBody: JSON.stringify(
      {
        institutionId: 'inst-id',
        id: 'queue-uuid',
        verifiedAmount: 24000,
        utrOrSlipNo: 'UTR123456',
        notes: 'Verified by teacher',
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      { success: true, message: 'Payment verified successfully', data: { id: 'queue-uuid', status: 'Verified & Deposited' } },
      null,
      2
    ),
    errorResponse: JSON.stringify({ success: false, error: 'institutionId and queueId (id) are required' }, null, 2),
  },
  {
    id: 'teacher-student-leave-list',
    title: 'Teacher Student Leave — Classes & Applications List',
    method: 'GET',
    path: '/api/teacher/student-leave',
    description:
      'Step 1 & 2: Fetches class-wise pending/approved student leave counts and student leave applications scoped to institutionId. Supports className, sectionName, status (All/Pending/Approved/Rejected), and search.',
    requestBody: JSON.stringify(
      {
        institutionId: 'inst-id',
        className: 'All Classes',
        sectionName: 'All Sections',
        status: 'all',
        search: '',
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        summary: { totalRequests: 5, pendingCount: 2, approvedCount: 3, rejectedCount: 0 },
        classes: [
          {
            className: 'Class 10th',
            sectionName: 'A',
            totalStudents: 42,
            pendingCount: 2,
            approvedCount: 3,
            rejectedCount: 0,
            allReviewed: false,
          },
        ],
        count: 1,
        applications: [
          {
            id: 'leave-uuid',
            studentName: 'Abhi Kumar',
            className: 'Class 10th',
            sectionName: 'A',
            rollNo: '17',
            leaveType: 'Medical Leave',
            fromDate: '2025-01-20',
            toDate: '2025-01-21',
            duration: 2,
            reason: 'Suffering from high viral fever and cold.',
            attachmentName: 'Medical_Certificate.pdf',
            status: 'Pending',
          },
        ],
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ success: false, error: 'institutionId is required (or pass Teacher Bearer token)' }, null, 2),
  },
  {
    id: 'teacher-student-leave-decision',
    title: 'Teacher Student Leave — Approve / Reject Decision',
    method: 'PATCH',
    path: '/api/teacher/student-leave/leave-uuid',
    description:
      'Step 3: Approves or rejects a student leave application with optional approvedDays and approver remarks (actionNotes).',
    requestBody: JSON.stringify(
      {
        institutionId: 'a0875b6f-a3bd-4d73-8d8e-322adc930455',
        studentId: '5cf9430c-78b6-4412-b467-1063cb2a9b1d',
        status: 'Approved',
        approvedDays: 1,
        actionNotes: 'Approved 1 day due to unit test revision.',
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        message: 'Student leave approved successfully',
        data: {
          id: 'leave-uuid',
          studentName: 'Abhi Kumar',
          duration: 2,
          approvedDays: 1,
          status: 'Approved',
          actionNotes: 'Approved 1 day due to unit test revision.',
        },
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ success: false, error: 'institutionId and valid status (Approved | Rejected | Pending) are required' }, null, 2),
  },
  {
    id: 'teacher-auth-logout',
    title: 'Teacher Logout',
    method: 'POST',
    path: '/api/teacher/auth/logout',
    description:
      'Logs out the teacher, clears the teacher_session cookie, and returns logout confirmation.',
    requestBody: JSON.stringify({}, null, 2),
    successResponse: JSON.stringify(
      {
        success: true,
        message: 'Teacher logged out successfully',
        teacherId: 'teacher-uuid',
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ success: false, error: 'Failed to logout' }, null, 2),
  },
  {
    id: 'teacher-complaints-options',
    title: 'Teacher Complaints — Form Options (Classes, Students, Roles & Staff)',
    method: 'GET',
    path: '/api/teacher/complaints/options',
    description:
      'Returns Complaint About options, Classes/Sections, Students (filtered by classId/sectionId), Department/Staff Roles, and Staff Members for Add Complaint.',
    requestBody: JSON.stringify({ institutionId: 'a0875b6f-a3bd-4d73-8d8e-322adc930455', classId: 'optional', sectionId: 'optional' }, null, 2),
    successResponse: JSON.stringify(
      {
        success: true,
        complaintAboutOptions: ['Student', 'Staff / Facility'],
        classes: [{ classId: 'class-uuid', sectionId: 'section-uuid', className: 'Class 1', sectionName: 'A' }],
        students: [{ studentId: 'stu-uuid', name: 'Aman Yadav', rollNo: '01', displayLabel: 'Aman Yadav (Roll #01)' }],
        departmentRoles: ['Maintenance Staff', 'IT & Multimedia Support', 'Teacher', 'Estate Maintenance Staff', 'Transport Staff', 'Administration'],
        staffMembers: [{ staffId: 'staff-uuid', name: 'Kamlesh Kumar', role: 'Teacher', displayLabel: 'Kamlesh Kumar (Teacher)' }],
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ success: false, error: 'institutionId is required' }, null, 2),
  },
  {
    id: 'teacher-complaints-list',
    title: 'Teacher Complaints — List & Filter Complaints',
    method: 'GET',
    path: '/api/teacher/complaints',
    description:
      'Fetches complaints scoped to institutionId with summary counts (total, openCount, inProgressCount, closedCount). Supports status, complaintAbout, fromDate, toDate, and search.',
    requestBody: JSON.stringify(
      { institutionId: 'inst-id', status: 'all', fromDate: '', toDate: '', search: '' },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        summary: { total: 4, openCount: 1, inProgressCount: 1, closedCount: 2 },
        count: 1,
        data: [
          {
            id: 'complaint-uuid',
            complaintCode: 'CMP-2026-089',
            complaintAbout: 'Student',
            className: 'Class 10',
            sectionName: 'A',
            studentName: 'Rohan Verma',
            subject: 'Frequent Disruption in Class 10-A During Period 3',
            status: 'In Progress',
          },
        ],
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ success: false, error: 'institutionId is required (or pass Teacher Bearer token)' }, null, 2),
  },
  {
    id: 'teacher-complaints-create',
    title: 'Teacher Complaints — Add Complaint (Student / Staff / Facility)',
    method: 'POST',
    path: '/api/teacher/complaints',
    description:
      'Submits a new complaint about a Student (with classId, sectionId, studentId) or Staff / Facility, with subject, incidentDetails/details, and optional attachmentUrl.',
    requestBody: JSON.stringify(
      {
        institutionId: 'a0875b6f-a3bd-4d73-8d8e-322adc930455',
        complaintAbout: 'Student',
        classId: 'c088ac3d-40a8-4fc8-8ad0-d8594f83eb8b',
        sectionId: 'f11ddeb4-f076-431c-abce-70d8bc4b902c',
        studentId: '5cf9430c-78b6-4412-b467-1063cb2a9b1d',
        subject: 'Classroom Indiscipline During Lecture',
        details: 'Student was repeatedly disrupting the class despite prior warning.',
        attachmentName: 'evidence.jpg',
        attachmentUrl: 'https://academy-setu.vercel.app/uploads/evidence.jpg',
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        message: 'Complaint submitted successfully',
        data: { id: 'complaint-uuid', complaintCode: 'CMP-2026-088', status: 'Open' },
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ success: false, error: 'institutionId, subject, and details are required' }, null, 2),
  },
  {
    id: 'teacher-complaints-update',
    title: 'Teacher Complaints — Update Status / Resolution',
    method: 'PATCH',
    path: '/api/teacher/complaints/complaint-uuid',
    description: 'Updates a complaint status (Open | In Progress | Closed) and resolutionNotes.',
    requestBody: JSON.stringify(
      { institutionId: 'inst-id', status: 'Closed', resolutionNotes: 'Cable replaced and tested.' },
      null,
      2
    ),
    successResponse: JSON.stringify(
      { success: true, message: 'Complaint updated successfully', data: { id: 'complaint-uuid', status: 'Closed' } },
      null,
      2
    ),
    errorResponse: JSON.stringify({ success: false, error: 'Complaint not found' }, null, 2),
  },
  {
    id: 'teacher-feedback-options',
    title: 'Teacher Feedback — Form Options (Roles, Staff & Facility Areas)',
    method: 'GET',
    path: '/api/teacher/feedback/options',
    description:
      'Returns Feedback About options, Employee Roles, Staff Members (with staffId and subjects), Facility Areas, and Rating Labels for the Add Feedback form.',
    requestBody: JSON.stringify({ institutionId: 'a0875b6f-a3bd-4d73-8d8e-322adc930455', role: 'Teacher' }, null, 2),
    successResponse: JSON.stringify(
      {
        success: true,
        feedbackAboutOptions: ['Staff Member', 'Organization / Facility'],
        employeeRoles: ['Teacher', 'Principal', 'Admin Staff', 'Librarian', 'Accountant', 'Lab Assistant'],
        staffMembers: [{ staffId: 'teacher-uuid', name: 'Kamlesh Kumar', role: 'Teacher', subjectsTaught: 'Mathematics', displayLabel: 'Kamlesh Kumar (Mathematics)' }],
        facilityAreas: ['Classroom Infrastructure', 'Library & Reference', 'Science / Computer Labs', 'Staff Room & Amenities', 'Sports & Grounds', 'Transport & Logistics'],
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ success: false, error: 'institutionId is required' }, null, 2),
  },
  {
    id: 'teacher-feedback-list',
    title: 'Teacher Feedback — List & Filter Feedback',
    method: 'GET',
    path: '/api/teacher/feedback',
    description:
      'Fetches feedback items scoped to institutionId with summary counts (total, openCount, inProgressCount, closedCount). Supports status, feedbackAbout, fromDate, toDate, and search.',
    requestBody: JSON.stringify(
      { institutionId: 'inst-id', status: 'all', fromDate: '', toDate: '', search: '' },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        summary: { total: 4, openCount: 1, inProgressCount: 1, closedCount: 2 },
        count: 1,
        data: [
          {
            id: 'feedback-uuid',
            feedbackCode: 'FB-2026-004',
            feedbackAbout: 'Organization / Facility',
            departmentArea: 'Organization / Library',
            subject: 'Library Reference Books Update',
            rating: 3,
            status: 'Open',
          },
        ],
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ success: false, error: 'institutionId is required (or pass Teacher Bearer token)' }, null, 2),
  },
  {
    id: 'teacher-feedback-create',
    title: 'Teacher Feedback — Add Feedback (Staff / Facility)',
    method: 'POST',
    path: '/api/teacher/feedback',
    description: 'Submits new feedback about a Staff Member or Organization / Facility with a 1-5 star rating and optional attachment.',
    requestBody: JSON.stringify(
      {
        institutionId: 'inst-id',
        feedbackAbout: 'Organization / Facility',
        departmentArea: 'Classroom Infrastructure',
        subject: 'Interactive Smart Boards in Grade 10',
        details: 'Stylus touch calibration is slightly off in Room 102.',
        rating: 4,
        attachmentName: '',
        attachmentUrl: '',
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        message: 'Feedback submitted successfully',
        data: { id: 'feedback-uuid', feedbackCode: 'FB-2026-003', rating: 4, status: 'Open' },
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ success: false, error: 'institutionId, subject, and details are required' }, null, 2),
  },
  {
    id: 'teacher-feedback-update',
    title: 'Teacher Feedback — Update Status / Resolution',
    method: 'PATCH',
    path: '/api/teacher/feedback/feedback-uuid',
    description: 'Updates feedback status (Open | In Progress | Closed) and resolutionNotes.',
    requestBody: JSON.stringify(
      { institutionId: 'inst-id', status: 'Closed', resolutionNotes: 'Calibration completed.' },
      null,
      2
    ),
    successResponse: JSON.stringify(
      { success: true, message: 'Feedback updated successfully', data: { id: 'feedback-uuid', status: 'Closed' } },
      null,
      2
    ),
    errorResponse: JSON.stringify({ success: false, error: 'Feedback not found' }, null, 2),
  },
  {
    id: 'teacher-suggestions-list',
    title: 'Teacher Suggestions — List & Filter Suggestions',
    method: 'GET',
    path: '/api/teacher/suggestions',
    description:
      'Fetches suggestions scoped to institutionId with summary counts (total, openCount, inProgressCount, closedCount). Supports status, category, fromDate, toDate, and search.',
    requestBody: JSON.stringify(
      { institutionId: 'inst-id', status: 'all', fromDate: '', toDate: '', search: '' },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        summary: { total: 4, openCount: 1, inProgressCount: 1, closedCount: 2 },
        count: 1,
        data: [
          {
            id: 'suggestion-uuid',
            suggestionCode: 'SUG-2026-042',
            category: 'Academic & Curriculum',
            title: 'AI & Robotics Hands-on Lab for Classes 9 & 10',
            status: 'In Progress',
          },
        ],
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ success: false, error: 'institutionId is required (or pass Teacher Bearer token)' }, null, 2),
  },
  {
    id: 'teacher-suggestions-create',
    title: 'Teacher Suggestions — Add Suggestion',
    method: 'POST',
    path: '/api/teacher/suggestions',
    description: 'Submits a new innovation or improvement suggestion with optional supporting proposal attachment.',
    requestBody: JSON.stringify(
      {
        institutionId: 'inst-id',
        category: 'Academic & Curriculum',
        title: 'AI & Robotics Experiential Coding Lab',
        details: 'Introduce weekend experiential workshops on micro-controllers and Python.',
        attachmentName: '',
        attachmentUrl: '',
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        message: 'Suggestion submitted successfully',
        data: { id: 'suggestion-uuid', suggestionCode: 'SUG-2026-042', status: 'Open' },
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ success: false, error: 'institutionId, title, and details are required' }, null, 2),
  },
  {
    id: 'teacher-suggestions-update',
    title: 'Teacher Suggestions — Update Status / Review Notes',
    method: 'PATCH',
    path: '/api/teacher/suggestions/suggestion-uuid',
    description: 'Updates suggestion status (Open | In Progress | Closed) and resolutionNotes.',
    requestBody: JSON.stringify(
      { institutionId: 'inst-id', status: 'Closed', resolutionNotes: 'Approved for next term.' },
      null,
      2
    ),
    successResponse: JSON.stringify(
      { success: true, message: 'Suggestion updated successfully', data: { id: 'suggestion-uuid', status: 'Closed' } },
      null,
      2
    ),
    errorResponse: JSON.stringify({ success: false, error: 'Suggestion not found' }, null, 2),
  },
  {
    id: 'teacher-gate-pass-update',
    title: 'Teacher Gate Pass — Update / Exit Gate',
    method: 'PATCH',
    path: '/api/teacher/gate-pass/gate-pass-uuid',
    description: 'Updates entryGate, exitGate, status, or vehicleNo for a gate pass.',
    requestBody: JSON.stringify(
      { institutionId: 'inst-id', exitGate: 'Exit Gate - 3', status: 'Exited' },
      null,
      2
    ),
    successResponse: JSON.stringify(
      { success: true, message: 'Gate pass updated', data: { id: 'gate-pass-uuid', exitGate: 'Exit Gate - 3', status: 'Exited' } },
      null,
      2
    ),
    errorResponse: JSON.stringify({ success: false, error: 'Gate pass not found for this institution' }, null, 2),
  },
  {
    id: 'teacher-gate-pass-options',
    title: 'Teacher Gate Pass — All Dropdown Options (Classes, Relations, Gates)',
    method: 'GET',
    path: '/api/teacher/gate-pass/options',
    description:
      'Returns all dropdown options for the Gate Pass module: passTypes, userTypes, classes (with sections), relations, entryGates, and exitGates.',
    requestBody: JSON.stringify({ institutionId: 'inst-id' }, null, 2),
    successResponse: JSON.stringify(
      {
        success: true,
        passTypes: [{ value: 'one-time', label: 'One Time Gate Pass' }, { value: 'permanent', label: 'Permanent Gate Pass' }],
        userTypes: [{ value: 'Student', label: "Student's Relative" }, { value: 'Visitor', label: 'Visitor' }],
        classes: [{ className: 'Class 1', sections: ['A', 'B'] }],
        relations: ['Father', 'Mother', 'Brother', 'Sister', 'Uncle', 'Aunt', 'Grandparent', 'Guardian', 'Driver'],
        entryGates: ['Gate 1', 'Gate 2', 'Gate 3', 'Main Gate'],
        exitGates: ['Gate 1', 'Gate 2', 'Gate 3', 'Main Gate'],
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ success: false, error: 'institutionId query param (or Teacher Bearer token) is required' }, null, 2),
  },
  {
    id: 'teacher-gate-pass-students',
    title: 'Teacher Gate Pass — Student Dropdown Lookup',
    method: 'GET',
    path: '/api/teacher/gate-pass/students',
    description: 'Fetches students filtered by institutionId, className, and sectionName for Gate Pass dropdowns.',
    requestBody: JSON.stringify(
      { institutionId: 'inst-id', className: 'Class V', sectionName: 'B' },
      null,
      2
    ),
    successResponse: JSON.stringify(
      { success: true, data: [{ id: 'student-uuid', name: 'Ansh', rollNo: 19, className: 'Class V', sectionName: 'B', parentsMobile: '9999999999' }] },
      null,
      2
    ),
    errorResponse: JSON.stringify({ success: false, error: 'institutionId query param is required' }, null, 2),
  },
  {
    id: 'teacher-fees-student-detail',
    title: 'Teacher Fee Collection — Student Fee Breakdown & Banks',
    method: 'GET',
    path: '/api/teacher/fees-collection/student-uuid',
    description: 'Fetches student due months, fee heads, and Online Manual Pay bank details (QR/Account/UPI).',
    requestBody: JSON.stringify({ institutionId: 'inst-id' }, null, 2),
    successResponse: JSON.stringify(
      { success: true, student: { id: 'student-uuid', name: 'Abhi Kumar' }, totalDue: 4000, months: [], onlineManualBanks: [] },
      null,
      2
    ),
    errorResponse: JSON.stringify({ success: false, error: 'Student not found for this institution' }, null, 2),
  },
  {
    id: 'teacher-profile-detail',
    title: 'Teacher Profile — Full Detail (Attendance, Personal, Documents)',
    method: 'GET',
    path: '/api/teacher/profile',
    description:
      'Fetches full profile for the logged-in teacher: header info, Attendance & Leave Quota summary, Personal (Basic, Background, Address), and Documents.',
    requestBody: JSON.stringify({ teacherId: '1ecd0a19-5d2f-4c55-a926-4bb6e9c3787a' }, null, 2),
    successResponse: JSON.stringify(
      {
        success: true,
        data: {
          id: 'teacher-uuid',
          name: 'Ashok Kumar',
          idNo: 'Teach123',
          gender: 'Male',
          religion: 'Hindu',
          category: 'OBC',
          attendanceRecord: { percentage: 98.5, totalPresent: 70, absent: 2, leave: 1, halfDay: 0 },
          personal: {
            basicInfo: { name: 'Ashok Kumar', email: 'ashokkumar123@gmail.com', mobile: '+91 9999999999' },
            backgroundDetails: { nationality: 'Indian', biometricId: 'AS123456' },
            addressInfo: { city: 'Noida', state: 'Uttar Pradesh', country: 'India' },
          },
          documents: { experienceLetterUrl: '', profilePhotoUrl: '', items: [] },
        },
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ success: false, error: 'Teacher Bearer token (or teacherId query param) is required' }, null, 2),
  },
  {
    id: 'teacher-change-password',
    title: 'Teacher Change Password — Update Password',
    method: 'POST',
    path: '/api/teacher/auth/change-password',
    description:
      'Updates the logged-in teacher password using Bearer token (or teacherId), newPassword, and confirmPassword.',
    requestBody: JSON.stringify(
      {
        teacherId: 'teacher-uuid',
        newPassword: 'new_secure_password',
        confirmPassword: 'new_secure_password',
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      { success: true, message: 'Password updated successfully' },
      null,
      2
    ),
    errorResponse: JSON.stringify(
      { success: false, error: 'New password and confirm password do not match' },
      null,
      2
    ),
  },
  {
    id: 'student-auth-logout',
    title: 'Student Logout',
    method: 'POST',
    path: '/api/student/auth/logout',
    description:
      'Logs out the student, clears the student_session cookie, and returns logout confirmation.',
    requestBody: JSON.stringify({}, null, 2),
    successResponse: JSON.stringify(
      {
        success: true,
        message: 'Student logged out successfully',
        studentId: '5cf9430c-78b6-4412-b467-1063cb2a9b1d',
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ success: false, error: 'Failed to logout' }, null, 2),
  },
  {
    id: 'student-change-password',
    title: 'Student Change Password',
    method: 'POST',
    path: '/api/student/auth/change-password',
    description:
      'Updates the logged-in student’s password (New Password + Confirm New Password). Supports Bearer token, student_session cookie, or studentId.',
    requestBody: JSON.stringify(
      {
        studentId: '5cf9430c-78b6-4412-b467-1063cb2a9b1d',
        newPassword: 'Aman@123',
        confirmPassword: 'Aman@123',
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        message: 'Password updated successfully',
        studentId: '5cf9430c-78b6-4412-b467-1063cb2a9b1d',
      },
      null,
      2
    ),
    errorResponse: JSON.stringify(
      { success: false, error: 'New password and confirm password do not match' },
      null,
      2
    ),
  },
  {
    id: 'student-forgot-password-send-otp',
    title: 'Student Forgot Password Step 1 — Send OTP',
    method: 'POST',
    path: '/api/student/auth/forgot-password/send-otp',
    description:
      'Step 1 (Request OTP screen): Matches student by email or phone number and generates default OTP 1234 valid for 10 minutes.',
    requestBody: JSON.stringify(
      {
        email: 'amanyadav@gmail.com',
        phone: '',
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        message: 'OTP sent successfully',
        studentId: '5cf9430c-78b6-4412-b467-1063cb2a9b1d',
        username: 'amanyadav@gmail.com',
        maskedPhone: '******3210',
        otp: '1234',
        expiresInMinutes: 10,
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ success: false, error: 'No student found matching these details' }, null, 2),
  },
  {
    id: 'student-forgot-password-verify-otp',
    title: 'Student Forgot Password Step 2 — Verify OTP',
    method: 'POST',
    path: '/api/student/auth/forgot-password/verify-otp',
    description:
      'Step 2 (Enter OTP screen): Verifies OTP (1234) for the email or phone number and issues a one-time resetToken for Step 3.',
    requestBody: JSON.stringify(
      {
        email: 'amanyadav@gmail.com',
        phone: '',
        otp: '1234',
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        message: 'OTP verified successfully',
        studentId: '5cf9430c-78b6-4412-b467-1063cb2a9b1d',
        resetToken: 'reset-uuid-token',
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ success: false, error: 'Invalid or expired OTP' }, null, 2),
  },
  {
    id: 'student-forgot-password-reset',
    title: 'Student Forgot Password Step 3 — Set New Password',
    method: 'POST',
    path: '/api/student/auth/forgot-password/reset-password',
    description:
      'Step 3 (Set New Password screen): Resets the student password using the resetToken from Step 2.',
    requestBody: JSON.stringify(
      {
        resetToken: 'reset-uuid-token',
        newPassword: 'Aman@123',
        confirmPassword: 'Aman@123',
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        message: 'Password reset successfully',
        studentId: '5cf9430c-78b6-4412-b467-1063cb2a9b1d',
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ success: false, error: 'Invalid or expired reset token' }, null, 2),
  },
  {
    id: 'student-forgot-username-send-otp',
    title: 'Student Forgot Username Step 1 — Send OTP',
    method: 'POST',
    path: '/api/student/auth/forgot-username/send-otp',
    description:
      'Step 1: Verifies mobile number and Other Details (detailType: admissionNo | registrationNo | dob, detailValue), and sends default OTP 1234 valid for 10 minutes.',
    requestBody: JSON.stringify(
      {
        phone: '9876543210',
        detailType: 'admissionNo',
        detailValue: 'ADM-1796490156676',
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        message: 'OTP sent successfully',
        studentId: '5cf9430c-78b6-4412-b467-1063cb2a9b1d',
        maskedPhone: '******3210',
        otp: '1234',
        expiresInMinutes: 10,
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ success: false, error: 'No student found matching mobile number and details' }, null, 2),
  },
  {
    id: 'student-forgot-username-verify-otp',
    title: 'Student Forgot Username Step 2 & 3 — Verify OTP & Show Username',
    method: 'POST',
    path: '/api/student/auth/forgot-username/verify-otp',
    description:
      'Step 2 & 3: Verifies OTP (1234) and returns the student’s username (email, admissionNo, registrationNo, name).',
    requestBody: JSON.stringify(
      {
        phone: '9876543210',
        otp: '1234',
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        message: 'OTP verified successfully',
        studentId: '5cf9430c-78b6-4412-b467-1063cb2a9b1d',
        name: 'Aman Yadav',
        username: 'amanyadav@gmail.com',
        email: 'amanyadav@gmail.com',
        admissionNo: 'ADM-1796490156676',
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ success: false, error: 'Invalid or expired OTP' }, null, 2),
  },
  {
    id: 'student-homework-subjects',
    title: 'Student Homework Step 1 — Subjects (Timetable & Remark Overview)',
    method: 'GET',
    path: '/api/student/homework/subjects',
    description:
      'Step 1 (Select Subject screen): Resolves the logged-in student (via Bearer token, student_session cookie, or studentId query param), fetches subjects & teachers from their class/section timetable merged with assigned homeworks, and returns pendingCount, assignedCount, rescheduleCount, completedCount, and Remark Today overview.',
    requestBody: JSON.stringify(
      {
        studentId: '5cf9430c-78b6-4412-b467-1063cb2a9b1d',
        institutionId: 'a0875b6f-a3bd-4d73-8d8e-322adc930455',
        date: '2026-12-25',
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        student: {
          id: '5cf9430c-78b6-4412-b467-1063cb2a9b1d',
          studentId: '5cf9430c-78b6-4412-b467-1063cb2a9b1d',
          name: 'Aman Yadav',
          classId: 'c088ac3d-40a8-4fc8-8ad0-d8594f83eb8b',
          sectionId: 'f11ddeb4-f076-431c-abce-70d8bc4b902c',
          rollNo: '01',
          admissionNo: 'ADM-1796490156676',
          institutionId: 'a0875b6f-a3bd-4d73-8d8e-322adc930455',
        },
        date: '2026-12-25',
        dayOfWeek: 'Friday',
        assignedSummary: { totalSubjects: 3, totalTasks: 6, dateTasks: 4 },
        assignedSubjects: [
          {
            subjectId: '7f8b2d10-1234-4a5b-9c0d-111111111111',
            subject: 'Mathematics',
            studentId: '5cf9430c-78b6-4412-b467-1063cb2a9b1d',
            classId: 'c088ac3d-40a8-4fc8-8ad0-d8594f83eb8b',
            sectionId: 'f11ddeb4-f076-431c-abce-70d8bc4b902c',
            teacherName: 'Ashok Kumar',
            fromTimetable: true,
            homeworkCount: 2,
            totalHomeworkCount: 3,
            pendingCount: 1,
            assignedCount: 1,
            rescheduleCount: 1,
            completedCount: 1,
          },
        ],
        subjects: [
          {
            subjectId: '7f8b2d10-1234-4a5b-9c0d-111111111111',
            subject: 'Mathematics',
            studentId: '5cf9430c-78b6-4412-b467-1063cb2a9b1d',
            classId: 'c088ac3d-40a8-4fc8-8ad0-d8594f83eb8b',
            sectionId: 'f11ddeb4-f076-431c-abce-70d8bc4b902c',
            teacherName: 'Ashok Kumar',
            fromTimetable: true,
            homeworkCount: 2,
            totalHomeworkCount: 3,
            pendingCount: 1,
            assignedCount: 1,
            rescheduleCount: 1,
            completedCount: 1,
          },
        ],
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ error: 'Student not found' }, null, 2),
  },
  {
    id: 'student-homework-list',
    title: 'Student Homework Step 2 — Subject Homework & Remarks List',
    method: 'GET',
    path: '/api/student/homework',
    description:
      'Step 2 (Subject Homework / Subject Remarks screen): Returns homework tasks & evaluations for the student filtered by subjectId (or subject), tab (homework | remarks), status (All | Pending | Assigned | Reschedule | Completed | Complete | Not Completed | Rescheduled), and optional date, including IDs, full attachmentUrl, status flags, remark, and rating.',
    requestBody: JSON.stringify(
      {
        studentId: '5cf9430c-78b6-4412-b467-1063cb2a9b1d',
        subjectId: '7f8b2d10-1234-4a5b-9c0d-111111111111',
        tab: 'homework',
        status: 'Completed',
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        student: {
          id: '5cf9430c-78b6-4412-b467-1063cb2a9b1d',
          studentId: '5cf9430c-78b6-4412-b467-1063cb2a9b1d',
          name: 'Aman Yadav',
          classId: 'c088ac3d-40a8-4fc8-8ad0-d8594f83eb8b',
          sectionId: 'f11ddeb4-f076-431c-abce-70d8bc4b902c',
        },
        subjectId: '7f8b2d10-1234-4a5b-9c0d-111111111111',
        subject: 'Mathematics',
        tab: 'homework',
        statusFilter: 'Completed',
        summary: {
          all: 3,
          pending: 1,
          assigned: 1,
          reschedule: 1,
          completed: 1,
          complete: 1,
          notCompleted: 0,
          rescheduled: 1,
          withRemark: 2,
        },
        homeworks: [
          {
            id: 'aman-hw-math-3',
            homeworkId: 'aman-hw-math-3',
            source: 'web',
            studentId: '5cf9430c-78b6-4412-b467-1063cb2a9b1d',
            classId: 'c088ac3d-40a8-4fc8-8ad0-d8594f83eb8b',
            sectionId: 'f11ddeb4-f076-431c-abce-70d8bc4b902c',
            subjectId: '7f8b2d10-1234-4a5b-9c0d-111111111111',
            subject: 'Mathematics',
            title: 'Chapter 2: Integers & Properties of Addition',
            description: 'Complete worksheet on properties of integers.',
            teacherName: 'Ashok Kumar',
            assignedDate: '2026-12-20',
            submissionDate: '2026-12-22',
            rescheduledDate: null,
            hasAttachment: true,
            attachmentName: 'Assignment_Worksheet_Q1_Q10.pdf',
            attachmentUrl: 'https://academy-setu.vercel.app/uploads/homework/Assignment_Worksheet_Q1_Q10.pdf',
            homeworkStatus: 'Completed',
            remarkStatus: 'Complete',
            status: 'Completed',
            isCompleted: true,
            isPending: false,
            isRescheduled: false,
            hasRemark: true,
            remark: 'Outstanding solution steps! Neat handwriting and accurate calculations throughout.',
            rating: 5,
            gradeLabel: 'A+ (Excellent)',
            evaluatedAt: '2026-12-24T19:01:13.244Z',
          },
        ],
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ error: 'Student authentication required' }, null, 2),
  },
  {
    id: 'student-homework-detail',
    title: 'Student Homework Step 3 — Homework Details',
    method: 'GET',
    path: '/api/student/homework/[id]',
    description:
      'Step 3 (Homework Details screen): Returns only assigned homework details — instructions, reference documents/worksheets with full attachmentUrl, assigned & submission dates, teacher info, and status flags.',
    requestBody: JSON.stringify(
      {
        id: 'aman-hw-math-3',
        studentId: '5cf9430c-78b6-4412-b467-1063cb2a9b1d',
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        student: {
          id: '5cf9430c-78b6-4412-b467-1063cb2a9b1d',
          studentId: '5cf9430c-78b6-4412-b467-1063cb2a9b1d',
          name: 'Aman Yadav',
          classId: 'c088ac3d-40a8-4fc8-8ad0-d8594f83eb8b',
          sectionId: 'f11ddeb4-f076-431c-abce-70d8bc4b902c',
        },
        assignedHomework: {
          id: 'aman-hw-math-3',
          homeworkId: 'aman-hw-math-3',
          source: 'web',
          studentId: '5cf9430c-78b6-4412-b467-1063cb2a9b1d',
          classId: 'c088ac3d-40a8-4fc8-8ad0-d8594f83eb8b',
          sectionId: 'f11ddeb4-f076-431c-abce-70d8bc4b902c',
          subjectId: '7f8b2d10-1234-4a5b-9c0d-111111111111',
          subject: 'Mathematics',
          title: 'Chapter 2: Integers & Properties of Addition',
          description: 'Complete worksheet on properties of integers.',
          teacherName: 'Ashok Kumar',
          assignedDate: '2026-12-20',
          submissionDate: '2026-12-22',
          rescheduledDate: null,
          hasAttachment: true,
          attachmentName: 'Assignment_Worksheet_Q1_Q10.pdf',
          attachmentUrl: 'https://academy-setu.vercel.app/uploads/homework/Assignment_Worksheet_Q1_Q10.pdf',
          submissionInstruction: 'Complete work in your notebook and submit to teacher.',
          homeworkStatus: 'Completed',
          status: 'Completed',
          isCompleted: true,
          isPending: false,
          isRescheduled: false,
        },
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ error: 'Homework not found for this student class/section' }, null, 2),
  },
  {
    id: 'student-homework-remark-subjects',
    title: 'Student Homework Remark Step 1 — Remark Subjects Overview',
    method: 'GET',
    path: '/api/student/homework/remarks/subjects',
    description:
      'Remark Step 1 (Select Subject — Remark Today tab): Returns Today’s Remarks Overview (totalRemarks, complete, notCompleted, rescheduled) and subject-wise remark counts with subjectId.',
    requestBody: JSON.stringify(
      {
        studentId: '5cf9430c-78b6-4412-b467-1063cb2a9b1d',
        date: '2026-12-26',
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        student: {
          id: '5cf9430c-78b6-4412-b467-1063cb2a9b1d',
          studentId: '5cf9430c-78b6-4412-b467-1063cb2a9b1d',
          name: 'Aman Yadav',
          classId: 'c088ac3d-40a8-4fc8-8ad0-d8594f83eb8b',
          sectionId: 'f11ddeb4-f076-431c-abce-70d8bc4b902c',
        },
        date: '2026-12-26',
        dayOfWeek: 'Saturday',
        remarkOverview: { totalRemarks: 4, totalSubjects: 2, complete: 3, notCompleted: 1, rescheduled: 0 },
        subjects: [
          {
            subjectId: '508aef3f-8dbe-4fba-a8f4-3d1001e3fc1c',
            subject: 'Mathematics',
            studentId: '5cf9430c-78b6-4412-b467-1063cb2a9b1d',
            classId: 'c088ac3d-40a8-4fc8-8ad0-d8594f83eb8b',
            sectionId: 'f11ddeb4-f076-431c-abce-70d8bc4b902c',
            teacherName: 'Ashok Kumar',
            remarkCount: 2,
            completeRemarks: 2,
            notCompletedRemarks: 0,
            rescheduledRemarks: 0,
          },
        ],
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ error: 'Student not found' }, null, 2),
  },
  {
    id: 'student-homework-remark-list',
    title: 'Student Homework Remark Step 2 — Subject Remarks List',
    method: 'GET',
    path: '/api/student/homework/remarks',
    description:
      'Remark Step 2 (Subject Remarks screen): Returns evaluated remarks filtered by subjectId, status (All | Complete | Not Completed | Rescheduled), and optional date.',
    requestBody: JSON.stringify(
      {
        studentId: '5cf9430c-78b6-4412-b467-1063cb2a9b1d',
        subjectId: '508aef3f-8dbe-4fba-a8f4-3d1001e3fc1c',
        status: 'All',
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        subjectId: '508aef3f-8dbe-4fba-a8f4-3d1001e3fc1c',
        subject: 'Mathematics',
        statusFilter: 'All',
        summary: { all: 2, complete: 2, notCompleted: 0, rescheduled: 0 },
        remarks: [
          {
            homeworkId: 'aman-hw-math-3',
            studentId: '5cf9430c-78b6-4412-b467-1063cb2a9b1d',
            classId: 'c088ac3d-40a8-4fc8-8ad0-d8594f83eb8b',
            sectionId: 'f11ddeb4-f076-431c-abce-70d8bc4b902c',
            subjectId: '508aef3f-8dbe-4fba-a8f4-3d1001e3fc1c',
            subject: 'Mathematics',
            title: 'Chapter 2: Integers & Properties of Addition',
            teacherName: 'Ashok Kumar',
            checkedBy: 'Ashok Kumar',
            assignedDate: '2026-12-20',
            submissionDate: '2026-12-22',
            rescheduledDate: null,
            hasRemark: true,
            remarkStatus: 'Complete',
            remark: 'Outstanding solution steps! Neat handwriting and accurate calculations throughout.',
            rating: 5,
            maxRating: 5,
            gradeLabel: 'A+ (Excellent)',
            verified: true,
            evaluatedAt: '2026-12-24T19:01:13.244Z',
          },
        ],
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ error: 'Student authentication required' }, null, 2),
  },
  {
    id: 'student-homework-remark',
    title: 'Student Homework Remark Step 3 — Teacher Remark Detail',
    method: 'GET',
    path: '/api/student/homework/[id]/remark',
    description:
      'Step 4 (Teacher Remark Detail screen): Separate endpoint returning only the student’s Teacher Remark evaluation (remarkStatus, remark, rating, gradeLabel, verified, evaluatedAt, rescheduledDate).',
    requestBody: JSON.stringify(
      {
        id: 'aman-hw-math-3',
        studentId: '5cf9430c-78b6-4412-b467-1063cb2a9b1d',
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        student: {
          id: '5cf9430c-78b6-4412-b467-1063cb2a9b1d',
          studentId: '5cf9430c-78b6-4412-b467-1063cb2a9b1d',
          name: 'Aman Yadav',
          classId: 'c088ac3d-40a8-4fc8-8ad0-d8594f83eb8b',
          sectionId: 'f11ddeb4-f076-431c-abce-70d8bc4b902c',
        },
        teacherRemark: {
          homeworkId: 'aman-hw-math-3',
          studentId: '5cf9430c-78b6-4412-b467-1063cb2a9b1d',
          classId: 'c088ac3d-40a8-4fc8-8ad0-d8594f83eb8b',
          sectionId: 'f11ddeb4-f076-431c-abce-70d8bc4b902c',
          subjectId: '7f8b2d10-1234-4a5b-9c0d-111111111111',
          subject: 'Mathematics',
          teacherName: 'Ashok Kumar',
          hasRemark: true,
          remarkStatus: 'Complete',
          remark: 'Outstanding solution steps! Neat handwriting and accurate calculations throughout.',
          rating: 5,
          maxRating: 5,
          gradeLabel: 'A+ (Excellent)',
          verified: true,
          rescheduledDate: null,
          evaluatedAt: '2026-12-24T19:01:13.244Z',
        },
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ error: 'Homework not found for this student class/section' }, null, 2),
  },
  {
    id: 'student-homework-status-update',
    title: 'Student Homework Step 5 — Update Homework Status & Remark',
    method: 'PATCH',
    path: '/api/student/homework/[id]',
    description:
      'Updates homework status (Pending | Completed | Not Completed | Rescheduled) and optional remark, rating, rescheduledDate, or attachmentName for the student.',
    requestBody: JSON.stringify(
      {
        id: 'aman-hw-math-1',
        studentId: '5cf9430c-78b6-4412-b467-1063cb2a9b1d',
        status: 'Completed',
        remark: 'Completed all Q1-Q10 exercises neatly.',
        rating: 5,
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        message: 'Homework status updated to Completed',
        homework: {
          id: 'aman-hw-math-1',
          status: 'Completed',
          isCompleted: true,
          isPending: false,
          hasRemark: true,
          remark: 'Completed all Q1-Q10 exercises neatly.',
          rating: 5,
        },
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ error: 'Valid status is required (Pending | Completed | Not Completed | Rescheduled)' }, null, 2),
  },
  {
    id: 'student-timetable-get',
    title: 'Student Timetable — Daily Class Schedule',
    method: 'GET',
    path: '/api/student/timetable',
    description:
      'Returns the logged-in student’s class & section timetable for the requested date or dayOfWeek (supports both institute_timetables and institute_timetable), including startTime, endTime, subject, teacherName, roomNo, isLunchBreak, isWeeklyOff, and weekDates strip.',
    requestBody: JSON.stringify(
      {
        studentId: 'student-uuid',
        institutionId: 'inst-id',
        date: '2026-12-24',
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        student: {
          id: 'student-uuid',
          name: 'Aman Yadav',
          className: 'Class 1',
          sectionName: 'A',
        },
        date: '2026-12-24',
        dayOfWeek: 'Thursday',
        isWeeklyOff: false,
        totalPeriods: 6,
        periods: [
          {
            startTime: '09:00 AM',
            endTime: '09:45 AM',
            subject: 'Maths',
            teacherName: 'Mr. Ashok Kumar',
            roomNo: '101',
            isLunchBreak: false,
          },
          {
            startTime: '12:00 PM',
            endTime: '12:30 PM',
            subject: 'Lunch Break',
            teacherName: '',
            roomNo: null,
            isLunchBreak: true,
          },
        ],
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ error: 'Student not found' }, null, 2),
  },
  {
    id: 'student-lesson-plans-list',
    title: 'Student Lesson Plans Step 1 — List & Filter by Date/Subject',
    method: 'GET',
    path: '/api/student/lesson-plans',
    description:
      'Step 1 (Lesson Plan list screen): Returns lesson plans for the logged-in student’s class & section from school_lesson_plans, enriched with teacherName from the class timetable, weekDates strip, and status (Current | Completed | Upcoming). Supports date, subject, search, and status filters.',
    requestBody: JSON.stringify(
      {
        studentId: 'student-uuid',
        date: '2026-12-24',
        subject: '',
        search: '',
        status: 'All',
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        date: '2026-12-24',
        totalPlans: 1,
        lessonPlans: [
          {
            id: 'plan-uuid',
            title: 'Lesson Plan Name',
            subject: 'Hindi',
            className: 'Class 1',
            section: 'A',
            teacherName: 'Alok Singh',
            description: 'Chapter overview and objectives',
            startDate: '2026-12-20',
            endDate: '2026-12-28',
            status: 'Current',
            progress: 50,
            totalMilestones: 2,
          },
        ],
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ error: 'Student not found' }, null, 2),
  },
  {
    id: 'student-lesson-plan-detail',
    title: 'Student Lesson Plans Step 2 — Detail & Milestones',
    method: 'GET',
    path: '/api/student/lesson-plans/[id]',
    description:
      'Step 2 (Subject Lesson Plan detail screen): Returns full lesson plan details, chapterFolder, methodology, attachmentName, teacherName, and the full milestones timeline.',
    requestBody: JSON.stringify(
      {
        id: 'plan-uuid',
        studentId: 'student-uuid',
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        lessonPlan: {
          id: 'plan-uuid',
          title: 'Lesson Plan Name',
          subject: 'Hindi',
          teacherName: 'Alok Singh',
          description: 'Chapter overview and objectives',
          startDate: '2026-12-20',
          endDate: '2026-12-28',
          status: 'Current',
          progress: 50,
          totalMilestones: 2,
          milestones: [
            {
              id: 1,
              topic: 'Introduction & Reading',
              startDate: '2026-12-20',
              endDate: '2026-12-23',
              completed: true,
            },
          ],
        },
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ error: 'Lesson plan not found for this student class/section' }, null, 2),
  },
  {
    id: 'student-academic-calendar',
    title: 'Student Academic Calendar — Institute-wise Month/Week/Day',
    method: 'GET',
    path: '/api/student/academic-calendar',
    description:
      'Institute-wise & class-filtered Academic Calendar for the logged-in student. Returns monthLabel, selectedDateLabel, legend (Exam, Holiday, Event, Meeting), date-wise days array for the entire month, selectedDateEvents, and events.',
    requestBody: JSON.stringify(
      {
        studentId: 'student-uuid',
        institutionId: 'inst-id',
        month: '2026-12',
        date: '2026-12-24',
        view: 'month',
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        view: 'month',
        month: '2026-12',
        monthLabel: 'December 2026',
        selectedDate: '2026-12-24',
        selectedDateLabel: 'Thursday, 24 December 2026',
        legend: [
          { type: 'Exam', color: '#ef4444' },
          { type: 'Holiday', color: '#f97316' },
          { type: 'Event', color: '#0d9488' },
          { type: 'Meeting', color: '#2563eb' },
        ],
        selectedDateEvents: [],
        days: [
          {
            date: '2026-12-25',
            dayOfMonth: 25,
            dayShort: 'Fri',
            isToday: false,
            isSelected: false,
            isSunday: false,
            hasEvents: true,
            eventCount: 1,
            primaryColor: '#f97316',
            primaryEventType: 'Holiday',
          },
        ],
        totalEvents: 1,
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ error: 'Student not found' }, null, 2),
  },
  {
    id: 'student-offline-tests-list',
    title: 'Student Offline Tests Step 1 — Completed & Scheduled List',
    method: 'GET',
    path: '/api/student/offline-tests',
    description:
      'Step 1 (Offline Tests screen): Returns summary, filter options (timePeriods: all | this_week | this_month | custom, subjects with subjectId), and tests filtered by tab (all | completed | scheduled), timePeriod, date/startDate/endDate, subjectId/subject, and search.',
    requestBody: JSON.stringify(
      {
        studentId: '5cf9430c-78b6-4412-b467-1063cb2a9b1d',
        tab: 'completed',
        timePeriod: 'all',
        date: '',
        subjectId: '508aef3f-8dbe-4fba-a8f4-3d1001e3fc1c',
        search: '',
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        tab: 'completed',
        appliedFilters: {
          timePeriod: 'all',
          date: null,
          startDate: null,
          endDate: null,
          subjectId: null,
          subject: 'All',
          search: '',
        },
        filters: {
          timePeriods: [
            { key: 'all', label: 'All' },
            { key: 'this_week', label: 'This Week' },
            { key: 'this_month', label: 'This Month' },
            { key: 'custom', label: 'Custom Date' },
          ],
          subjects: [
            { subjectId: null, subject: 'All' },
            { subjectId: '508aef3f-8dbe-4fba-a8f4-3d1001e3fc1c', subject: 'Mathematics' },
          ],
        },
        summary: { taken: 6, avgScore: 90.3, scheduled: 4, completedCount: 6, scheduledCount: 4, total: 10 },
        tests: [
          {
            id: 'test-uuid',
            subjectId: '508aef3f-8dbe-4fba-a8f4-3d1001e3fc1c',
            title: 'Mathematics Unit Test 1',
            subject: 'Mathematics',
            testDate: '2026-09-15',
            timing: '10:00 AM - 11:30 AM',
            duration: '1 hr 30 mins',
            room: 'Room 102 · Class V-A',
            evaluator: 'Mr. R.K. Sharma',
            status: 'Completed',
            resultStatus: 'Result Out',
            marksDisplay: '46/50',
            percentage: 92,
            grade: 'A+',
            rank: 2,
          },
        ],
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ error: 'Student not found' }, null, 2),
  },
  {
    id: 'student-offline-test-detail',
    title: 'Student Offline Tests Step 2 — Result & Syllabus Detail',
    method: 'GET',
    path: '/api/student/offline-tests/[id]',
    description:
      'Step 2 (Completed Result Modal & Scheduled Test Modal): Returns full offline test details including marksObtained, maxMarks, percentage, grade, rank, highestMarks, classAverage, teacherRemarks, syllabus, timing, duration, room, and evaluator.',
    requestBody: JSON.stringify(
      {
        id: 'test-uuid',
        studentId: 'student-uuid',
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        test: {
          id: 'test-uuid',
          title: 'Mathematics Unit Test 1',
          subject: 'Mathematics',
          status: 'Completed',
          marksObtained: 46,
          maxMarks: 50,
          marksDisplay: '46/50',
          percentage: 92,
          grade: 'A+',
          rank: 2,
          highestMarks: 49,
          classAverage: 37.5,
          teacherRemarks: 'Outstanding analytical skills and neat step-by-step solving.',
          syllabus: 'Chapter 1 to 3: Number Systems, Integers and Fractions',
        },
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ error: 'Offline test not found for this student class/section' }, null, 2),
  },
  {
    id: 'student-online-tests-list',
    title: 'Student Online Tests Step 1 — Online & Practice Test List',
    method: 'GET',
    path: '/api/student/online-tests',
    description:
      'Step 1 (Online Test / Practice Test tabs): Returns filter options (timePeriods, subjects with subjectId) and tests filtered by testType (all | online | practice), timePeriod (all | this_week | this_month | custom), date/startDate/endDate, subjectId/subject, and search.',
    requestBody: JSON.stringify(
      {
        studentId: '5cf9430c-78b6-4412-b467-1063cb2a9b1d',
        testType: 'online',
        timePeriod: 'all',
        date: '',
        subjectId: '508aef3f-8dbe-4fba-a8f4-3d1001e3fc1c',
        search: '',
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        testType: 'online',
        appliedFilters: {
          timePeriod: 'all',
          date: null,
          startDate: null,
          endDate: null,
          subjectId: null,
          subject: 'All',
          search: '',
        },
        filters: {
          timePeriods: [
            { key: 'all', label: 'All' },
            { key: 'this_week', label: 'This Week' },
            { key: 'this_month', label: 'This Month' },
            { key: 'custom', label: 'Custom Date' },
          ],
          subjects: [
            { subjectId: null, subject: 'All' },
            { subjectId: '508aef3f-8dbe-4fba-a8f4-3d1001e3fc1c', subject: 'Mathematics' },
          ],
        },
        totalTests: 2,
        onlineCount: 2,
        practiceCount: 0,
        tests: [
          {
            id: 'quiz-uuid',
            subjectId: '508aef3f-8dbe-4fba-a8f4-3d1001e3fc1c',
            title: 'MTH-TEST',
            subject: 'Maths',
            testType: 'online',
            quizDate: '2025-01-03',
            startTime: '11:00 AM',
            passingMarks: 40,
            totalMarks: 100,
            totalQuestions: 10,
            status: 'Completed',
            hasResult: true,
            marksObtained: 60,
            percentage: 90,
          },
        ],
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ error: 'Student not found' }, null, 2),
  },
  {
    id: 'student-online-test-detail',
    title: 'Student Online Tests Step 2 — Test Details & Questions',
    method: 'GET',
    path: '/api/student/online-tests/[id]',
    description:
      'Step 2 (View Details / Start Test): Returns full test metadata, instructions, and questions (without exposing correct answers during active attempt).',
    requestBody: JSON.stringify({ id: 'quiz-uuid', studentId: 'student-uuid' }, null, 2),
    successResponse: JSON.stringify(
      {
        success: true,
        test: { id: 'quiz-uuid', title: 'MTH-TEST', subject: 'Maths', duration: '30 mins', passingMarks: 40 },
        questions: [
          { id: 'q-uuid', questionNumber: 1, questionText: 'What is 2 + 2?', options: ['2', '3', '4', '5'], marks: 10 },
        ],
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ error: 'Online test not found' }, null, 2),
  },
  {
    id: 'student-online-test-start',
    title: 'Student Online Tests Step 3 — Start Test Attempt',
    method: 'POST',
    path: '/api/student/online-tests/[id]/start',
    description:
      'Step 3 (Start Test): Initializes an attempt record for the student and returns attemptId, startedAt, test metadata, and questions.',
    requestBody: JSON.stringify(
      {
        studentId: '5cf9430c-78b6-4412-b467-1063cb2a9b1d',
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        message: 'Test started',
        attempt: { attemptId: 'attempt-uuid', startedAt: '2026-12-26T16:55:00.000Z', status: 'In Progress' },
        test: { id: 'quiz-uuid', title: 'Fractions & Decimals Online Quiz', duration: '20 mins' },
        questions: [{ id: 'q-uuid', questionNumber: 1, questionText: 'What is 1/2 + 1/2?', options: ['1', '2', '1/4', '0'], marks: 10 }],
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ error: 'Online test not found for this student class/section' }, null, 2),
  },
  {
    id: 'student-online-test-submit',
    title: 'Student Online Tests Step 4 — Submit Answers & Auto-Grade',
    method: 'POST',
    path: '/api/student/online-tests/[id]/submit',
    description:
      'Step 4: Submits student answers, auto-grades against quiz questions, computes marks, correct/incorrect/skipped counts, accuracy, percentage, takenTime, and stores the result in institute_online_quiz_results.',
    requestBody: JSON.stringify(
      {
        studentId: 'student-uuid',
        takenTimeSeconds: 1515,
        answers: [{ questionId: 'q-uuid', selectedOption: '4' }],
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        message: 'Online test submitted successfully',
        result: {
          marksObtained: 60,
          totalMarks: 100,
          correctCount: 8,
          incorrectCount: 1,
          skippedCount: 1,
          accuracy: 90,
          percentage: 90,
          takenTime: '25:15',
          passed: true,
        },
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ error: 'Online test not found' }, null, 2),
  },
  {
    id: 'student-online-test-result',
    title: 'Student Online Tests Step 5 — View Result & Rank',
    method: 'GET',
    path: '/api/student/online-tests/[id]/result',
    description:
      'Step 5 (View Result screen): Returns marks, computed class rank, correct/incorrect/skipped counts, accuracy, percentage, takenTime, and Overview chart data.',
    requestBody: JSON.stringify({ id: 'quiz-uuid', studentId: '5cf9430c-78b6-4412-b467-1063cb2a9b1d' }, null, 2),
    successResponse: JSON.stringify(
      {
        success: true,
        result: {
          marks: 60,
          totalMarks: 100,
          rank: 1,
          correct: 8,
          incorrect: 1,
          skipped: 1,
          totalQuestions: 10,
          accuracy: 90,
          percentage: 90,
          takenTime: '25:15',
          passed: true,
        },
        overview: { totalQuestions: 10, correct: 8, incorrect: 1, skipped: 1 },
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ error: 'Result not found for this student yet' }, null, 2),
  },
  {
    id: 'student-online-test-answer-key',
    title: 'Student Online Tests Step 6 — Answer Key & Solutions',
    method: 'GET',
    path: '/api/student/online-tests/[id]/answer-key',
    description:
      'Step 6 (Answer Key screen after submit): Returns overview (totalQuestions, maxMarks, marksObtained, attempted, takenTime, percentage), filter counts (all | correct | incorrect | skipped), and question-by-question options, selectedOption, correctOption, and solution.',
    requestBody: JSON.stringify(
      {
        id: 'quiz-uuid',
        studentId: '5cf9430c-78b6-4412-b467-1063cb2a9b1d',
        filter: 'all',
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        overview: {
          totalQuestions: 3,
          maxMarks: 30,
          marksObtained: 30,
          attempted: 3,
          takenTime: '03:05',
          percentage: 100,
          correctCount: 3,
          incorrectCount: 0,
          skippedCount: 0,
        },
        filter: 'all',
        counts: { all: 3, correct: 3, incorrect: 0, skipped: 0 },
        questions: [
          {
            questionNumber: 1,
            questionText: 'What is 1/2 + 1/2?',
            labeledOptions: [
              { label: 'A', value: '1', isCorrect: true, isSelected: true },
              { label: 'B', value: '2', isCorrect: false, isSelected: false },
            ],
            selectedOption: '1',
            correctOption: '1',
            correctOptionLabel: 'A',
            status: 'correct',
            marks: 10,
            solution: 'Two halves make one whole.',
          },
        ],
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ error: 'Test not submitted yet. Submit the test to view Answer Key.' }, null, 2),
  },
  {
    id: 'student-transport-van-details',
    title: 'Student Transport — School Van & Route Details',
    method: 'GET',
    path: '/api/student/transport',
    description:
      'Returns the student’s assigned School Van & Route details (vehicleNo, vehicleType, tripStatus, currentLocation, coordinates, driver details with driverId/photo/contact, helper/attendant details, tripSchedule with dropLocation & stoppages).',
    requestBody: JSON.stringify(
      {
        studentId: 'student-uuid',
        institutionId: 'inst-id',
        routeId: '',
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        vanDetails: {
          id: 'route-uuid',
          routeCode: 'RT-01',
          routeName: 'Gomti Nagar - Campus',
          vehicle: {
            vehicleNo: 'UP32 AB 1234',
            vehicleName: 'Van 01',
            vehicleType: 'School Van (Force Traveller - AC)',
            tripStatus: 'On The Way',
            currentLocation: 'Gomti Nagar Crossing',
            latitude: 26.8467,
            longitude: 80.9462,
          },
          driver: {
            name: 'Deepak Kumar',
            driverId: 'DRV-107',
            contact: '+919876543210',
            photo: null,
          },
          helper: {
            name: 'Ramesh Singh',
            contact: '+919876543211',
          },
          tripSchedule: {
            startLocation: 'Gomti Nagar',
            startTime: '07:30 AM',
            dropLocation: 'St. Xavier School Campus Gate 2',
            endTime: '08:15 AM',
            stoppages: [],
          },
        },
        totalRoutes: 1,
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ error: 'Student not found' }, null, 2),
  },
  {
    id: 'student-notices-list',
    title: 'Student Notice Board Step 1 — Institute & Class Notices',
    method: 'GET',
    path: '/api/student/notices',
    description:
      'Step 1 (Notice Board list): Returns institute-wise & class-specific notices for the logged-in student (excluding Teacher/Staff Only notices), with category filter chips, search (title/category/refNo), isImportant badge, and attachment flags (hasImage, hasPdf).',
    requestBody: JSON.stringify(
      {
        studentId: 'student-uuid',
        category: 'All',
        search: '',
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        category: 'All',
        categories: ['All', 'Sports & Events', 'Examination', 'Holiday', 'Academic'],
        totalFound: 1,
        notices: [
          {
            id: 'notice-uuid',
            refNo: 'AS/2026/SP-104',
            category: 'Sports & Events',
            title: 'Annual Sports Day 2026 Participation & Schedule',
            isImportant: true,
            issuedBy: "Principal's Office",
            publishedDate: '2026-10-20',
            scheduledDate: '2026-10-25',
            scheduledTime: '08:30 AM',
            hasFile: true,
            hasPdf: true,
            fileName: 'Sports_Meet_Guidelines_2026.pdf',
          },
        ],
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ error: 'Student not found' }, null, 2),
  },
  {
    id: 'student-notice-detail',
    title: 'Student Notice Board Step 2 — Notice Details',
    method: 'GET',
    path: '/api/student/notices/[id]',
    description:
      'Step 2 (Notice Details screen): Returns the full notice message, refNo, issuedBy, publishedDate, scheduledDate, scheduledTime, and attached documents.',
    requestBody: JSON.stringify({ id: 'notice-uuid', studentId: 'student-uuid' }, null, 2),
    successResponse: JSON.stringify(
      {
        success: true,
        notice: {
          id: 'notice-uuid',
          refNo: 'AS/2026/SP-104',
          category: 'Sports & Events',
          title: 'Annual Sports Day 2026 Participation & Schedule',
          issuedBy: "Principal's Office",
          publishedDate: '2026-10-20',
          scheduledDate: '2026-10-25',
          scheduledTime: '08:30 AM',
          message: 'Full notice message...',
          attachments: [
            {
              fileName: 'Sports_Meet_Guidelines_2026.pdf',
              fileUrl: 'https://...',
              fileType: 'PDF',
            },
          ],
        },
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ error: 'Notice not found for this student' }, null, 2),
  },
  {
    id: 'student-study-material-videos',
    title: 'Student Study Material — Video Lectures (Class-Matched)',
    method: 'GET',
    path: '/api/student/study-material/videos',
    description:
      'Returns only video lectures from school_study_materials that match the logged-in student’s institute, class_name, and section. Supports subject and search filters.',
    requestBody: JSON.stringify({ studentId: 'student-uuid', institutionId: 'inst-id', subject: '', search: '' }, null, 2),
    successResponse: JSON.stringify(
      {
        success: true,
        totalVideos: 1,
        videos: [
          {
            id: 'mat-uuid',
            subject: 'Physics',
            title: 'Laws of Motion Video',
            videoUrl: 'https://youtube.com/...',
            teacherName: 'Alok Kumar',
            date: '2026-11-17',
          },
        ],
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ error: 'Student not found' }, null, 2),
  },
  {
    id: 'student-study-material-notes',
    title: 'Student Study Material — Notes & PDFs (Class-Matched)',
    method: 'GET',
    path: '/api/student/study-material/notes',
    description:
      'Returns only notes, PDFs, and web resources from school_study_materials that match the logged-in student’s institute, class_name, and section. Supports subject and search filters.',
    requestBody: JSON.stringify({ studentId: 'student-uuid', institutionId: 'inst-id', subject: '', search: '' }, null, 2),
    successResponse: JSON.stringify(
      {
        success: true,
        totalNotes: 2,
        notes: [
          {
            id: 'mat-uuid',
            subject: 'Physics',
            title: 'New material',
            contentType: 'pdf',
            fileUrl: 'https://...',
            fileName: 'New_material.pdf',
            fileSize: '2.5 MB',
            allowDownload: true,
            teacherName: 'Alok Kumar',
            date: '2026-11-17',
          },
        ],
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ error: 'Student not found' }, null, 2),
  },
  {
    id: 'student-study-material-subjects',
    title: 'Student Study Material — Subjects (Class-Matched)',
    method: 'GET',
    path: '/api/student/study-material/subjects',
    description:
      'Returns class-matched subjects aggregated from school_study_materials and school_study_material_lessons with initial, subjectCode, bookName, description, videoCount, notesCount, and lessonCount.',
    requestBody: JSON.stringify({ studentId: 'student-uuid', institutionId: 'inst-id', search: '' }, null, 2),
    successResponse: JSON.stringify(
      {
        success: true,
        totalSubjects: 2,
        subjects: [
          {
            subject: 'Physics',
            initial: 'P',
            subjectCode: 'Phy001',
            bookName: 'Physics Book',
            description: 'Physics study materials, notes, and chapters for Class 1.',
            teacherName: 'Subject Teacher',
            videoCount: 0,
            notesCount: 2,
            lessonCount: 0,
            totalMaterials: 2,
          },
        ],
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ error: 'Student not found' }, null, 2),
  },
  {
    id: 'student-attendance-get',
    title: 'Student Attendance — Monthly Calendar & List View',
    method: 'GET',
    path: '/api/student/attendance',
    description:
      'Returns the logged-in student’s attendance from institute_attendance for the requested session, month, and date, including summary counts, calendarDays, selectedDateRecord, and list.',
    requestBody: JSON.stringify(
      {
        studentId: '5cf9430c-78b6-4412-b467-1063cb2a9b1d',
        institutionId: 'a0875b6f-a3bd-4d73-8d8e-322adc930455',
        session: '2026-27',
        month: '2026-12',
        date: '2026-12-26',
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        session: '2026-27',
        sessions: ['2026-27'],
        sessionRange: { startDate: '2026-04-01', endDate: '2027-03-31' },
        month: '2026-12',
        monthLabel: 'Nov 2026',
        selectedDate: '2026-11-02',
        selectedDateLabel: 'Monday, November 2, 2026',
        summary: {
          present: 10,
          absent: 2,
          halfDay: 2,
          late: 1,
          leave: 0,
          holiday: 1,
          weekOff: 4,
          totalMarked: 15,
          attendancePercentage: 80,
        },
        selectedDateRecord: {
          date: '2026-11-02',
          status: 'Present',
          inTime: '09:15 AM',
          outTime: '03:30 PM',
          remarks: '',
          sourceMode: 'QR Scanner',
          markedBy: 'Ashok Kumar',
        },
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ error: 'Student not found' }, null, 2),
  },
  {
    id: 'student-leave-list',
    title: 'Student Leave Step 1 — My Leave Quota & History',
    method: 'GET',
    path: '/api/student/leave',
    description:
      'Step 1 (My Leave screen): Returns leave quota (totalAvailable, casual, medical, halfDay), status summary counts (all, pending, approved, rejected), and leave history from institute_leave_requests.',
    requestBody: JSON.stringify({ studentId: 'student-uuid', institutionId: 'inst-id', status: 'All' }, null, 2),
    successResponse: JSON.stringify(
      {
        success: true,
        quota: {
          totalAvailable: 21,
          casual: { used: 8, total: 12 },
          medical: { used: 4, total: 12 },
          halfDay: { used: 3, total: 12 },
        },
        summary: { all: 4, pending: 1, approved: 2, rejected: 1 },
        leaves: [
          {
            id: 'leave-uuid',
            leaveType: 'Casual Leave',
            fromDate: '2025-01-03',
            toDate: '2025-01-03',
            duration: 1,
            reason: "Attending cousin sister's wedding ceremony in hometown.",
            status: 'Approved',
          },
        ],
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ error: 'Student not found' }, null, 2),
  },
  {
    id: 'student-leave-apply',
    title: 'Student Leave Step 2 — Apply Leave (Single / Multiple Days)',
    method: 'POST',
    path: '/api/student/leave',
    description:
      'Step 2 (Apply Leave screen): Submits a single-day or multi-day leave request into institute_leave_requests (visible immediately on the Website & Teacher App for approval).',
    requestBody: JSON.stringify(
      {
        studentId: 'student-uuid',
        dayMode: 'multiple',
        fromDate: '2026-12-24',
        toDate: '2026-12-25',
        leaveType: 'Casual Leave',
        reason: 'Attending family ceremony in hometown.',
        attachmentName: '',
        attachmentUrl: '',
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        message: 'Leave request submitted successfully',
        leave: {
          id: 'leave-uuid',
          leaveType: 'Casual Leave',
          fromDate: '2026-12-24',
          toDate: '2026-12-25',
          duration: 2,
          status: 'Pending',
        },
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ error: 'leaveType, fromDate, and reason are required' }, null, 2),
  },
  {
    id: 'student-leave-detail',
    title: 'Student Leave Step 3 — Leave Details & Application Timeline',
    method: 'GET',
    path: '/api/student/leave/[id]',
    description:
      'Step 3 (Leave Details screen): Returns full leave details, attachment, reviewer info, and step-by-step Application Timeline.',
    requestBody: JSON.stringify({ id: 'leave-uuid', studentId: 'student-uuid' }, null, 2),
    successResponse: JSON.stringify(
      {
        success: true,
        leave: {
          id: 'leave-uuid',
          leaveType: 'Casual Leave',
          fromDate: '2025-01-03',
          toDate: '2025-01-03',
          duration: 1,
          status: 'Approved',
          approvedBy: 'Ashutosh Singh (Class Teacher)',
        },
        timeline: [
          { title: 'Application Submitted', completed: true },
          { title: 'Approved by Class Teacher', reviewer: 'Ashutosh Singh (Class Teacher)', completed: true },
        ],
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ error: 'Leave request not found' }, null, 2),
  },
  {
    id: 'student-school-details',
    title: 'Student My School — School & Student Info',
    method: 'GET',
    path: '/api/student/school',
    description:
      'Returns the logged-in student’s profile badges (rollNo, className, sectionName, studentType, gender, category, rteStudent) and full School Information from institutions (affiliatedTo, schoolCode, affiliationCode, contactPerson, email, phoneNo, mobileNo, whatsappNo, address, pincode, city, state).',
    requestBody: JSON.stringify({ studentId: 'student-uuid', institutionId: 'inst-id' }, null, 2),
    successResponse: JSON.stringify(
      {
        success: true,
        student: {
          id: 'student-uuid',
          name: 'Aman Yadav',
          rollNo: '17',
          className: 'Class 1',
          sectionName: 'A',
          studentType: 'Old',
          gender: 'Male',
          category: 'OBC',
          rteStudent: 'NO',
        },
        school: {
          id: 'inst-id',
          name: 'Cosmopolitan Inter',
          affiliatedTo: 'CBSE',
          schoolCode: '34534',
          affiliationCode: '45',
          contactPerson: 'Fahad',
          email: 'cosmopolitan@gmail.com',
          phoneNo: '8858552322',
          mobileNo: '8858552322',
          whatsappNo: '8858552322',
          address: 'na',
          pincode: '226021',
          city: 'Lucknow',
          state: 'UP',
        },
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ error: 'School / Institution not found' }, null, 2),
  },
  {
    id: 'student-dashboard-get',
    title: 'Student Dashboard — Fees, Attendance Today & Homework Status',
    method: 'GET',
    path: '/api/student/dashboard',
    description:
      'Returns student home dashboard summary: fees (currentDue, totalDue, totalPaid, totalFee), attendanceToday (status, isPresent, label), homeworkToday (status, isCompleted, completedCount, pendingCount, label), and unread notification count.',
    requestBody: JSON.stringify(
      {
        studentId: '5cf9430c-78b6-4412-b467-1063cb2a9b1d',
        institutionId: 'a0875b6f-a3bd-4d73-8d8e-322adc930455',
        session: '2026-27',
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        session: '2026-27',
        student: {
          id: '5cf9430c-78b6-4412-b467-1063cb2a9b1d',
          studentId: '5cf9430c-78b6-4412-b467-1063cb2a9b1d',
          name: 'Aman Yadav',
          classId: 'c088ac3d-40a8-4fc8-8ad0-d8594f83eb8b',
          sectionId: 'f11ddeb4-f076-431c-abce-70d8bc4b902c',
          session: '2026-27',
        },
        fees: { currentDue: 12000, totalDue: 24000, totalPaid: 12000, totalFee: 36000 },
        attendanceToday: { date: '2026-12-25', status: 'Present', isPresent: true, label: 'Aman Yadav Present Today' },
        homeworkToday: {
          date: '2026-12-25',
          status: 'Not Completed',
          isCompleted: false,
          totalCount: 2,
          completedCount: 0,
          pendingCount: 2,
          label: 'Today Homework are not completed',
        },
        notifications: { unreadCount: 3, totalCount: 5 },
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ error: 'Student not found' }, null, 2),
  },
  {
    id: 'student-notifications-list',
    title: 'Student Notifications — List (All / Unread / Read)',
    method: 'GET',
    path: '/api/student/notifications',
    description:
      'Lists notifications for the student with filter (all | unread | read) and summary counts (total, unread, read).',
    requestBody: JSON.stringify(
      {
        studentId: '5cf9430c-78b6-4412-b467-1063cb2a9b1d',
        filter: 'all',
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        filter: 'all',
        summary: { total: 5, unread: 3, read: 2 },
        notifications: [
          {
            id: 'notif-uuid',
            title: 'Fee Reminder',
            message: 'Please clear your Q3 fee before 30 Dec.',
            targetAudience: 'All',
            isRead: false,
            readAt: null,
            sentAt: '2026-12-25T00:00:00.000Z',
          },
        ],
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ error: 'Student not found' }, null, 2),
  },
  {
    id: 'student-notifications-mark-all-read',
    title: 'Student Notifications — Mark All as Read',
    method: 'PATCH',
    path: '/api/student/notifications',
    description: 'Marks all unread notifications as read for the logged-in student.',
    requestBody: JSON.stringify({ studentId: '5cf9430c-78b6-4412-b467-1063cb2a9b1d' }, null, 2),
    successResponse: JSON.stringify(
      { success: true, message: 'All notifications marked as read', markedCount: 3 },
      null,
      2
    ),
    errorResponse: JSON.stringify({ error: 'Student not found' }, null, 2),
  },
  {
    id: 'student-notification-detail',
    title: 'Student Notifications — Details',
    method: 'GET',
    path: '/api/student/notifications/[id]',
    description: 'Fetches notification detail (optionally pass markAsRead=true to auto-mark as read).',
    requestBody: JSON.stringify(
      { id: 'notif-uuid', studentId: '5cf9430c-78b6-4412-b467-1063cb2a9b1d', markAsRead: 'true' },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        notification: {
          id: 'notif-uuid',
          title: 'Fee Reminder',
          message: 'Please clear your Q3 fee before 30 Dec.',
          isRead: true,
        },
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ error: 'Notification not found' }, null, 2),
  },
  {
    id: 'student-notification-mark-read',
    title: 'Student Notifications — Mark as Read / Unread',
    method: 'PATCH',
    path: '/api/student/notifications/[id]',
    description: 'Marks a single notification as read (isRead: true) or unread (isRead: false).',
    requestBody: JSON.stringify(
      { id: 'notif-uuid', studentId: '5cf9430c-78b6-4412-b467-1063cb2a9b1d', isRead: true },
      null,
      2
    ),
    successResponse: JSON.stringify(
      { success: true, message: 'Notification marked as read', notificationId: 'notif-uuid', isRead: true },
      null,
      2
    ),
    errorResponse: JSON.stringify({ error: 'Student not found' }, null, 2),
  },
  {
    id: 'student-notification-delete',
    title: 'Student Notifications — Delete',
    method: 'DELETE',
    path: '/api/student/notifications/[id]',
    description: 'Deletes (hides) a notification for the logged-in student.',
    requestBody: JSON.stringify(
      { id: 'notif-uuid', studentId: '5cf9430c-78b6-4412-b467-1063cb2a9b1d' },
      null,
      2
    ),
    successResponse: JSON.stringify(
      { success: true, message: 'Notification deleted successfully', notificationId: 'notif-uuid' },
      null,
      2
    ),
    errorResponse: JSON.stringify({ error: 'Student not found' }, null, 2),
  },
  {
    id: 'student-file-upload',
    title: 'Student File Upload — Upload Document / Image',
    method: 'POST',
    path: '/api/student/file/upload',
    description:
      'Multipart/form-data file/image upload endpoint for Student App (field: file, optional: folder, studentId). Also accepts JSON base64. Returns both relative path (/api/file/[id]) and full url.',
    requestBody: JSON.stringify(
      {
        _contentType: 'multipart/form-data',
        file: '<binary image or pdf file>',
        folder: 'leave',
        studentId: '5cf9430c-78b6-4412-b467-1063cb2a9b1d',
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        message: 'File uploaded successfully',
        path: '/api/file/file-uuid',
        url: 'https://academy-setu.vercel.app/api/file/file-uuid',
        fileUrl: 'https://academy-setu.vercel.app/api/file/file-uuid',
        fileName: 'medical_certificate.jpg',
        file: {
          id: 'file-uuid',
          fileId: 'file-uuid',
          fileName: 'medical_certificate.jpg',
          mimeType: 'image/jpeg',
          fileSize: 18432,
          folder: 'leave',
          path: '/api/file/file-uuid',
          url: 'https://academy-setu.vercel.app/api/file/file-uuid',
        },
      },
      null,
      2
    ),
    errorResponse: JSON.stringify(
      { success: false, error: 'A non-empty file is required in multipart form-data (field: file)' },
      null,
      2
    ),
  },
  {
    id: 'common-file-upload',
    title: 'Common File Upload — /api/file/upload',
    method: 'POST',
    path: '/api/file/upload',
    description:
      'Universal multipart/form-data image/file upload endpoint (field: file, optional: folder). Also accepts JSON base64. Returns both relative path (/api/file/[id]) and full url.',
    requestBody: JSON.stringify(
      {
        _contentType: 'multipart/form-data',
        file: '<binary image or pdf file>',
        folder: 'general',
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        message: 'File uploaded successfully',
        path: '/api/file/file-uuid',
        url: 'https://academy-setu.vercel.app/api/file/file-uuid',
        fileUrl: 'https://academy-setu.vercel.app/api/file/file-uuid',
        fileName: 'attachment.png',
      },
      null,
      2
    ),
    errorResponse: JSON.stringify(
      { success: false, error: 'File size exceeds 10 MB limit' },
      null,
      2
    ),
  },
  {
    id: 'student-pay-fee',
    title: 'Student Pay Fee — Due Fees & Monthly Breakdown',
    method: 'GET',
    path: '/api/student/pay-fee',
    description:
      'Returns student info, total outstanding due summary (totalDue, monthsDue, totalItems, overdueDate), and month-wise due fee breakdown items for selection.',
    requestBody: JSON.stringify(
      {
        studentId: '5cf9430c-78b6-4412-b467-1063cb2a9b1d',
        session: '2026-27',
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        session: '2026-27',
        summary: { totalDue: 35250, monthsDue: 6, totalItems: 25, fineIncluded: 0, overdueDate: '10 Oct 2026' },
        months: [
          {
            month: '2026-10',
            monthLabel: 'Oct 2026',
            dueDate: '10 Oct 2026',
            isOverdue: true,
            totalAmount: 5500,
            itemsCount: 4,
            items: [{ id: 'item-uuid', title: 'Tuition Fee', dueAmount: 3150, status: 'DUE' }],
          },
        ],
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ success: false, error: 'Unauthorized' }, null, 2),
  },
  {
    id: 'student-pay-fee-payment-options-get',
    title: 'Student Pay Fee — Get Payment Button Options (Gateway / Online Manual)',
    method: 'GET',
    path: '/api/student/pay-fee/payment-options',
    description:
      'Returns whether Pay via Payment Gateway (Instant) and Online Manual Payment / QR buttons are enabled for the student app.',
    requestBody: JSON.stringify(
      {
        studentId: '5cf9430c-78b6-4412-b467-1063cb2a9b1d',
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        institutionId: 'a0875b6f-a3bd-4d73-8d8e-322adc930455',
        paymentOptions: {
          paymentGatewayEnabled: true,
          onlineManualEnabled: true,
          gatewayProvider: 'TEST_GATEWAY',
          gatewayTestMode: true,
        },
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ success: false, error: 'institutionId or studentId (or Student Bearer token) is required' }, null, 2),
  },
  {
    id: 'student-pay-fee-payment-options-update',
    title: 'Student Pay Fee — Enable / Disable Payment Gateway & Online Manual Buttons',
    method: 'PATCH',
    path: '/api/student/pay-fee/payment-options',
    description:
      'Toggles paymentGatewayEnabled and onlineManualEnabled for the student app (supports PATCH or POST).',
    requestBody: JSON.stringify(
      {
        institutionId: 'a0875b6f-a3bd-4d73-8d8e-322adc930455',
        paymentGatewayEnabled: true,
        onlineManualEnabled: true,
        gatewayProvider: 'TEST_GATEWAY',
        gatewayTestMode: true,
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        message: 'Payment options updated successfully',
        institutionId: 'a0875b6f-a3bd-4d73-8d8e-322adc930455',
        paymentOptions: {
          paymentGatewayEnabled: true,
          onlineManualEnabled: true,
          gatewayProvider: 'TEST_GATEWAY',
          gatewayTestMode: true,
        },
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ success: false, error: 'institutionId or studentId (or Student Bearer token) is required' }, null, 2),
  },
  {
    id: 'student-pay-fee-manual-details',
    title: 'Student Pay Fee — Online Manual Details (QR, Bank Account, UPI)',
    method: 'GET',
    path: '/api/student/pay-fee/manual-details',
    description:
      'Returns the institute bank account details, UPI ID, and dynamic UPI QR payload (upiUri + qrImageUrl) for Online Manual Pay.',
    requestBody: JSON.stringify(
      {
        studentId: '5cf9430c-78b6-4412-b467-1063cb2a9b1d',
        amount: 24000,
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        amount: 24000,
        qrCode: {
          upiId: 'academysetu@okbic',
          payeeName: 'Delhi Public School',
          upiUri: 'upi://pay?pa=academysetu@okbic&pn=Delhi+Public+School&cu=INR&am=24000.00',
          qrImageUrl: 'https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=...',
        },
        bankAccount: {
          accountNo: '0341101990',
          ifscCode: 'SBIN0003411',
          accountHolderName: 'Delhi Public School',
          bankName: 'State Bank of India',
        },
        upi: {
          upiId: 'academysetu@okbic',
          bankingName: 'Delhi Public School',
          verified: true,
        },
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ success: false, error: 'Unauthorized' }, null, 2),
  },
  {
    id: 'student-pay-fee-manual-submit',
    title: 'Student Pay Fee — Submit Online Manual Payment & Screenshots',
    method: 'POST',
    path: '/api/student/pay-fee/manual-submit',
    description:
      'Submits one or multiple manual payment amounts with uploaded screenshot URLs (/api/student/file/upload). Saves to student payment history and pushes into institute/teacher Payment Verification queue.',
    requestBody: JSON.stringify(
      {
        studentId: '5cf9430c-78b6-4412-b467-1063cb2a9b1d',
        session: '2026-27',
        paymentChannel: 'UPI',
        selectedItemIds: [],
        totalDueAmount: 24000,
        payments: [
          {
            amount: 10000,
            screenshotUrl: 'https://academy-setu.vercel.app/uploads/proof1.jpg',
            fileName: 'proof1.jpg',
            utrNo: 'UTR1234567890',
          },
          {
            amount: 14000,
            screenshotUrl: 'https://academy-setu.vercel.app/uploads/proof2.jpg',
            fileName: 'proof2.jpg',
            utrNo: 'UTR9876543210',
          },
        ],
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        message: 'Manual payment screenshot(s) submitted for verification',
        data: {
          id: 'payment-uuid',
          receiptNo: 'MAN-2026-123456',
          totalDueAmount: 24000,
          paidAmount: 24000,
          remainingDue: 0,
          status: 'Pending Verification',
        },
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ success: false, error: 'Payment entry #1 requires screenshotUrl (upload via /api/student/file/upload first)' }, null, 2),
  },
  {
    id: 'student-pay-fee-gateway-initiate',
    title: 'Student Pay Fee — Initiate Payment Gateway Order (Test Mode)',
    method: 'POST',
    path: '/api/student/pay-fee/gateway/initiate',
    description:
      'Creates a test payment gateway order (Razorpay/Test Gateway) for selected fee items or a custom amount. Returns orderId, keyId, and verifyEndpoint.',
    requestBody: JSON.stringify(
      {
        studentId: '5cf9430c-78b6-4412-b467-1063cb2a9b1d',
        session: '2026-27',
        gateway: 'TEST_GATEWAY',
        selectedItemIds: [],
        amount: 24000,
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        message: 'Test payment gateway order initiated',
        data: {
          orderId: 'ORD-TEST-1798455439-123',
          gateway: 'TEST_GATEWAY',
          amount: 24000,
          currency: 'INR',
          status: 'CREATED',
          testMode: true,
          keyId: 'rzp_test_academysetu',
          verifyEndpoint: '/api/student/pay-fee/gateway/verify',
        },
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ success: false, error: 'Positive amount or valid due selectedItemIds is required' }, null, 2),
  },
  {
    id: 'student-pay-fee-gateway-verify',
    title: 'Student Pay Fee — Verify Payment Gateway Order (Test Mode)',
    method: 'POST',
    path: '/api/student/pay-fee/gateway/verify',
    description:
      'Verifies a test payment gateway order, marks selected fee items as PAID, and logs the transaction in Paid Fee Log.',
    requestBody: JSON.stringify(
      {
        studentId: '5cf9430c-78b6-4412-b467-1063cb2a9b1d',
        orderId: 'ORD-TEST-1798455439-123',
        status: 'SUCCESS',
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        message: 'Payment verified successfully (Test Gateway)',
        data: {
          orderId: 'ORD-TEST-1798455439-123',
          paymentId: 'PAY-TEST-1798455450',
          transactionId: 'TXN-9842105',
          receiptNo: 'REC-GW-2026-12345',
          amount: 24000,
          status: 'Paid',
          paymentType: 'Payment Gateway',
        },
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ success: false, error: 'Gateway order not found for this student' }, null, 2),
  },
  {
    id: 'student-paid-fee-log',
    title: 'Student Paid Fee Log — Fee Summary & Transaction History',
    method: 'GET',
    path: '/api/student/paid-fee-log',
    description:
      'Returns session-wise Fee Summary (totalFee, discount, totalPaid, totalDue) and Transaction History (Paid & Under Verification) with feeType and month filters.',
    requestBody: JSON.stringify(
      {
        studentId: '5cf9430c-78b6-4412-b467-1063cb2a9b1d',
        session: '2026-27',
        feeType: 'all',
        month: 'all',
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        session: '2026-27',
        sessions: ['2025-26', '2026-27'],
        summary: { totalFee: 50000, discount: 1000, totalPaid: 24000, totalDue: 25000 },
        filters: { feeTypes: ['Class Fee', 'Transportation Fee'], months: ['May', 'Jun'] },
        count: 1,
        data: [
          {
            id: 'txn-uuid',
            title: 'Class Fee',
            amount: 24000,
            status: 'Paid',
            transactionId: 'TXN-9842105',
            paymentType: 'Payment Gateway',
            date: '15 May 2026',
            time: '10:30 AM',
            month: 'May',
            receiptNo: 'REC-GW-2026-12345',
          },
        ],
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ success: false, error: 'Unauthorized' }, null, 2),
  },
  {
    id: 'student-fee-structure',
    title: 'Student Fee Structure — Overview, Annual & Monthly Components',
    method: 'GET',
    path: '/api/student/fee-structure',
    description:
      'Returns the student’s session-wise Fee Structure: Fee Overview (netPayableAmount, balanceDue, grossFee, discount, totalPaid, totalDue, clearedPercentage), Annual & One-Time Fees, and Monthly Fee Structure (selected month summary + fee components).',
    requestBody: JSON.stringify(
      {
        studentId: '5cf9430c-78b6-4412-b467-1063cb2a9b1d',
        session: '2026-27',
        month: '2026-12',
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        session: '2026-27',
        overview: {
          session: '2026-27',
          netPayableAmount: 85750,
          balanceDue: 35250,
          grossFee: 94000,
          discount: 8250,
          totalPaid: 50500,
          totalDue: 35250,
          clearedPercentage: 59,
        },
        annualAndOneTime: {
          summary: { totalItems: 5, totalFee: 22000, discount: 2250, netPayable: 19750, paid: 17500, due: 2250 },
          items: [
            {
              title: 'Admission Fee',
              frequency: 'One-Time',
              dueDate: '15 Apr 2026',
              status: 'PAID',
              baseFee: 10000,
              discount: 1500,
              netPayable: 8500,
              paid: 8500,
              dueBalance: 0,
              receiptNo: 'REC-ADM-2026-081',
            },
          ],
        },
        monthly: {
          selectedMonth: '2026-12',
          selectedMonthLabel: 'Dec 2026',
          summary: { dueDate: '10 Dec 2026', status: 'PENDING', baseFee: 6000, discount: 500, netPayable: 5500, dueBalance: 5500 },
          components: [
            { title: 'Tuition Fee', status: 'DUE', baseFee: 3500, discount: 350, netPayable: 3150, dueBalance: 3150, concessionReason: '10% Academic Scholarship' },
          ],
        },
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ error: 'Student not found' }, null, 2),
  },
  {
    id: 'student-profile-details',
    title: 'Student Profile — Full Profile Details',
    method: 'GET',
    path: '/api/student/profile',
    description:
      'Returns complete Student Profile Details: header badges (rollNo, classId, sectionId, studentType, gender, category, rteStudent), attendanceDetails, admissionDetails, studentDetails, parentsDetails, addressDetails, and documents.',
    requestBody: JSON.stringify(
      {
        studentId: '5cf9430c-78b6-4412-b467-1063cb2a9b1d',
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        profile: {
          id: '5cf9430c-78b6-4412-b467-1063cb2a9b1d',
          studentId: '5cf9430c-78b6-4412-b467-1063cb2a9b1d',
          classId: 'c088ac3d-40a8-4fc8-8ad0-d8594f83eb8b',
          sectionId: 'f11ddeb4-f076-431c-abce-70d8bc4b902c',
          name: 'Aman Yadav',
          rollNo: '01',
          studentType: 'Old',
          gender: 'Male',
          category: 'OBC',
          rteStudent: 'NO',
          attendanceDetails: { percentage: 98.5, presentCount: 104, absentCount: 2, badgeLabel: 'Excellent Student' },
          admissionDetails: { academicYear: '2026-27', admissionNo: 'ADM-1796490156676', medium: 'English', stream: 'Science', house: 'Blue' },
          studentDetails: { mobileNo: '9876543210', dob: '2010-10-30', bloodGroup: 'AB+', nationality: 'Indian', religion: 'Hindu', category: 'OBC' },
          parentsDetails: { fatherName: 'Rajesh Yadav', fatherMobile: '9876543210', motherName: 'Sunita Yadav', motherMobile: '9876543211' },
          addressDetails: { country: 'India', state: 'Uttar Pradesh', district: 'Lucknow', pincode: '226010', address: '123, Gomti Nagar' },
          documents: [{ id: 'doc-1', title: 'Transfer Certificate', fileName: 'Transfer_Certificate.pdf', fileUrl: 'https://academy-setu.vercel.app/uploads/docs/Transfer_Certificate.pdf' }],
        },
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ error: 'Student not found' }, null, 2),
  },
  {
    id: 'student-contact-support',
    title: 'Student Help & Support — Contact Support',
    method: 'GET',
    path: '/api/student/support',
    description:
      'Returns the student’s profile badges and Contact Support details (contactPerson, email, phoneNo, mobileNo, whatsappNo, website, address, pincode, city, state).',
    requestBody: JSON.stringify(
      {
        studentId: '5cf9430c-78b6-4412-b467-1063cb2a9b1d',
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        support: {
          institutionId: 'a0875b6f-a3bd-4d73-8d8e-322adc930455',
          schoolName: 'Delhi Public School',
          contactPerson: 'Rahul',
          email: 'info@dpslucknow.edu.in',
          phoneNo: '9999999991',
          mobileNo: '9999999991',
          whatsappNo: '9999999991',
          website: 'academysetu.com',
          address: 'Gomti Nagar Extension, Sector 4, Lucknow',
          pincode: '226010',
          city: 'Lucknow',
          state: 'Uttar Pradesh',
        },
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ error: 'Institution support details not found' }, null, 2),
  },
  {
    id: 'student-transport-fee-get',
    title: 'Student Transport Fee — Paid & Due Months',
    method: 'GET',
    path: '/api/student/transport-fee',
    description:
      'Returns Bus Transport Service summary (paidMonths, dueMonths), availableMonths, paid transport fee receipts, and selectable due transport fee months. Supports optional month filter (e.g. 2026-06 or Jun 2026 or all).',
    requestBody: JSON.stringify(
      {
        studentId: '5cf9430c-78b6-4412-b467-1063cb2a9b1d',
        session: '2026-27',
        month: 'all',
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        session: '2026-27',
        service: { serviceName: 'Bus Transport Service', routeName: 'Route 04 - Sector 15 Express', paidMonths: 1, dueMonths: 6 },
        paidFees: [
          {
            id: 'fee-uuid-1',
            month: '2026-06',
            monthLabel: 'Jun 2026',
            title: 'Jun 2026 Transport Fee',
            status: 'PAID',
            amountPaid: 1000,
            transactionId: '123456789',
            paymentMode: 'Offline',
          },
        ],
        dueFees: [
          {
            id: 'fee-uuid-2',
            month: '2026-05',
            monthLabel: 'May 2026',
            dueDate: '31-May-2026',
            amount: 1000,
            status: 'DUE',
          },
        ],
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ error: 'Student not found' }, null, 2),
  },
  {
    id: 'student-transport-fee-pay',
    title: 'Student Transport Fee — Proceed To Pay',
    method: 'POST',
    path: '/api/student/transport-fee',
    description:
      'Marks selected due transport fee IDs as PAID and returns updated paidFees and dueFees.',
    requestBody: JSON.stringify(
      {
        studentId: '5cf9430c-78b6-4412-b467-1063cb2a9b1d',
        session: '2026-27',
        feeIds: ['fee-uuid-2'],
        paymentMode: 'Online',
        transactionId: 'TXN-987654',
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        message: 'Transport fee payment recorded successfully',
        transactionId: 'TXN-987654',
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ success: false, error: 'feeIds array is required' }, null, 2),
  },
  {
    id: 'student-complaints-list',
    title: 'Student Complaints — List & Filter',
    method: 'GET',
    path: '/api/student/complaints',
    description:
      'Fetches complaints submitted by the logged-in student with summary counts (total, openCount, inProgressCount, closedCount) and filters (status, complaintAbout, date, fromDate, toDate, search).',
    requestBody: JSON.stringify(
      {
        studentId: '5cf9430c-78b6-4412-b467-1063cb2a9b1d',
        status: 'all',
        fromDate: '2026-12-01',
        toDate: '2026-12-31',
        date: '',
        search: '',
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        summary: { total: 1, openCount: 1, inProgressCount: 0, closedCount: 0 },
        count: 1,
        data: [{ id: 'cmp-uuid', complaintCode: 'CMP-2026-101', subject: 'Classroom Fan Issue', date: '2026-12-27', createdDate: '2026-12-27', status: 'Open' }],
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ success: false, error: 'Student not found' }, null, 2),
  },
  {
    id: 'student-complaints-create',
    title: 'Student Complaints — Submit Complaint',
    method: 'POST',
    path: '/api/student/complaints',
    description: 'Submits a new complaint for the logged-in student. Also supports GET/PATCH/DELETE at /api/student/complaints/[id].',
    requestBody: JSON.stringify(
      {
        studentId: '5cf9430c-78b6-4412-b467-1063cb2a9b1d',
        complaintAbout: 'Staff / Facility',
        departmentRole: 'Maintenance',
        subject: 'Classroom Fan Not Working',
        details: 'Ceiling fan in Class 1-A is making noise.',
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      { success: true, message: 'Complaint submitted successfully', data: { id: 'cmp-uuid', complaintCode: 'CMP-2026-101', status: 'Open' } },
      null,
      2
    ),
    errorResponse: JSON.stringify({ success: false, error: 'subject and details are required' }, null, 2),
  },
  {
    id: 'student-feedback-list',
    title: 'Student Feedback — List & Filter',
    method: 'GET',
    path: '/api/student/feedback',
    description:
      'Fetches feedback submitted by the logged-in student with summary counts (total, openCount, reviewedCount, closedCount) and filters (status, feedbackAbout, fromDate, toDate, search).',
    requestBody: JSON.stringify({ studentId: '5cf9430c-78b6-4412-b467-1063cb2a9b1d', status: 'all', date: '2026-12-27', fromDate: '2026-12-01', toDate: '2026-12-31' }, null, 2),
    successResponse: JSON.stringify(
      {
        success: true,
        summary: { total: 1, openCount: 1, reviewedCount: 0, closedCount: 0 },
        count: 1,
        data: [{ id: 'fb-uuid', feedbackCode: 'FB-2026-201', subject: 'Great Maths Classes', rating: 5, status: 'Open', date: '2026-12-27', createdDate: '2026-12-27' }],
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ success: false, error: 'Student not found' }, null, 2),
  },
  {
    id: 'student-feedback-create',
    title: 'Student Feedback — Submit Feedback',
    method: 'POST',
    path: '/api/student/feedback',
    description: 'Submits new feedback with rating (1-5) and optional attachment (multipart file or attachmentName/attachmentUrl) for the logged-in student. Also supports GET/PATCH/DELETE at /api/student/feedback/[id].',
    requestBody: JSON.stringify(
      {
        studentId: '5cf9430c-78b6-4412-b467-1063cb2a9b1d',
        feedbackAbout: 'Staff Member',
        staffName: 'Ashok Kumar',
        subject: 'Excellent Teaching Style',
        details: 'Fractions were explained very clearly with examples.',
        rating: 5,
        attachmentName: 'feedback_photo.png',
        attachmentUrl: 'https://academy-setu.vercel.app/api/file/file-uuid',
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        message: 'Feedback submitted successfully',
        data: {
          id: 'fb-uuid',
          feedbackCode: 'FB-2026-201',
          rating: 5,
          attachmentName: 'feedback_photo.png',
          attachmentUrl: 'https://academy-setu.vercel.app/api/file/file-uuid',
          status: 'Open',
        },
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ success: false, error: 'subject and details are required' }, null, 2),
  },
  {
    id: 'student-suggestions-list',
    title: 'Student Suggestions — List & Filter',
    method: 'GET',
    path: '/api/student/suggestions',
    description:
      'Fetches suggestions submitted by the logged-in student with summary counts (total, openCount, reviewedCount, implementedCount) and filters (status, category, fromDate, toDate, search).',
    requestBody: JSON.stringify({ studentId: '5cf9430c-78b6-4412-b467-1063cb2a9b1d', status: 'all', date: '2026-12-27', fromDate: '2026-12-01', toDate: '2026-12-31' }, null, 2),
    successResponse: JSON.stringify(
      {
        success: true,
        summary: { total: 1, openCount: 1, reviewedCount: 0, implementedCount: 0 },
        count: 1,
        data: [{ id: 'sug-uuid', suggestionCode: 'SUG-2026-301', title: 'Add More Story Books', status: 'Open', date: '2026-12-27', createdDate: '2026-12-27' }],
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ success: false, error: 'Student not found' }, null, 2),
  },
  {
    id: 'student-suggestions-create',
    title: 'Student Suggestions — Submit Suggestion',
    method: 'POST',
    path: '/api/student/suggestions',
    description: 'Submits a new suggestion for the logged-in student. Also supports GET/PATCH/DELETE at /api/student/suggestions/[id].',
    requestBody: JSON.stringify(
      {
        studentId: '5cf9430c-78b6-4412-b467-1063cb2a9b1d',
        category: 'Library & Sports',
        title: 'More Picture Books in Library',
        details: 'Please add illustrated science story books for Class 1.',
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      { success: true, message: 'Suggestion submitted successfully', data: { id: 'sug-uuid', suggestionCode: 'SUG-2026-301', status: 'Open' } },
      null,
      2
    ),
    errorResponse: JSON.stringify({ success: false, error: 'title and details are required' }, null, 2),
  },
  {
    id: 'teacher-file-upload',
    title: 'Teacher File Upload — Upload Image / Document (Multipart)',
    method: 'POST',
    path: '/api/teacher/file/upload',
    description:
      'Multipart/form-data image/file upload endpoint for Teacher App (field: file, optional: folder, teacherId). Also accepts JSON base64. Returns relative path (/api/file/[id]) and full url.',
    requestBody: JSON.stringify(
      {
        _contentType: 'multipart/form-data',
        file: '<binary image or pdf file>',
        folder: 'gate-pass',
        teacherId: 'teacher-uuid',
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        message: 'File uploaded successfully',
        path: '/api/file/file-uuid',
        url: 'https://academy-setu.vercel.app/api/file/file-uuid',
        fileUrl: 'https://academy-setu.vercel.app/api/file/file-uuid',
        fileName: 'visitor_photo.jpg',
      },
      null,
      2
    ),
    errorResponse: JSON.stringify(
      { success: false, error: 'A non-empty file is required in multipart form-data (field: file)' },
      null,
      2
    ),
  },
  {
    id: 'teacher-other-feedback-list',
    title: 'Teacher Other Feedback — List & Filter by Date',
    method: 'GET',
    path: '/api/teacher/other-feedback',
    description:
      'Lists teacher Other Feedback items (status: In Review | Resolved, replyCount, replies) with date, fromDate, toDate, status, and search filters.',
    requestBody: JSON.stringify({ institutionId: 'a0875b6f-a3bd-4d73-8d8e-322adc930455', status: 'all', date: '2026-12-27', fromDate: '2026-12-01', toDate: '2026-12-31' }, null, 2),
    successResponse: JSON.stringify(
      {
        success: true,
        summary: { total: 1, inReviewCount: 1, resolvedCount: 0 },
        count: 1,
        data: [{ id: 'of-uuid', title: 'Staff Room AC Maintenance', description: 'Needs servicing before summer.', status: 'In Review', replyCount: 0, date: '2026-12-27', createdDate: '2026-12-27' }],
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ success: false, error: 'institutionId is required (or pass Teacher Bearer token)' }, null, 2),
  },
  {
    id: 'teacher-other-feedback-create',
    title: 'Teacher Other Feedback / Concern — Add Concern',
    method: 'POST',
    path: '/api/teacher/other-concerns',
    description:
      'Submits a new Other Concern (also available at /api/teacher/other-feedback) with concernCategory, priorityLevel, subject/title, description, attachmentName, and attachmentUrl.',
    requestBody: JSON.stringify(
      {
        institutionId: 'a0875b6f-a3bd-4d73-8d8e-322adc930455',
        teacherId: '51227966-2e75-4376-a78c-23eb03be230f',
        concernCategory: 'Campus Logistics & Parking',
        priorityLevel: 'High / Urgent',
        subject: 'South Gate faculty parking allocation',
        description: 'Need 10 reserved slots near South Gate for morning faculty.',
        attachmentName: 'parking_map.png',
        attachmentUrl: 'https://academy-setu.vercel.app/uploads/parking_map.png',
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      { success: true, message: 'Other feedback submitted successfully', data: { id: 'of-uuid', title: 'Staff Room AC Maintenance', status: 'In Review' } },
      null,
      2
    ),
    errorResponse: JSON.stringify({ success: false, error: 'institutionId and title/subject are required' }, null, 2),
  },
  {
    id: 'student-other-feedback-list',
    title: 'Student Other Feedback — List & Filter by Date',
    method: 'GET',
    path: '/api/student/other-feedback',
    description:
      'Lists student Other Feedback items (status: In Review | Resolved, replyCount, replies) with date, fromDate, toDate, status, and search filters.',
    requestBody: JSON.stringify({ studentId: '5cf9430c-78b6-4412-b467-1063cb2a9b1d', status: 'all', date: '2026-12-27', fromDate: '2026-12-01', toDate: '2026-12-31' }, null, 2),
    successResponse: JSON.stringify(
      {
        success: true,
        summary: { total: 1, inReviewCount: 1, resolvedCount: 0 },
        count: 1,
        data: [{ id: 'of-uuid', title: 'Drinking Water Cooler', description: 'Please check water filter on 2nd floor.', status: 'In Review', replyCount: 0, date: '2026-12-27', createdDate: '2026-12-27' }],
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ success: false, error: 'Student not found' }, null, 2),
  },
  {
    id: 'student-other-feedback-create',
    title: 'Student Other Feedback — Add Feedback',
    method: 'POST',
    path: '/api/student/other-feedback',
    description:
      'Submits a new Other Feedback item (title required, description optional). Also supports GET/PATCH/DELETE at /api/student/other-feedback/[id].',
    requestBody: JSON.stringify(
      {
        studentId: '5cf9430c-78b6-4412-b467-1063cb2a9b1d',
        title: 'Drinking Water Cooler',
        description: 'Please check water filter on 2nd floor.',
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      { success: true, message: 'Other feedback submitted successfully', data: { id: 'of-uuid', title: 'Drinking Water Cooler', status: 'In Review' } },
      null,
      2
    ),
    errorResponse: JSON.stringify({ success: false, error: 'title/subject is required' }, null, 2),
  },
  {
    id: 'student-id-card',
    title: 'Student ID Card — View, Download & Share',
    method: 'GET',
    path: '/api/student/id-card',
    description:
      'Returns the student’s digital ID Card details (cardNumber, session, validTill, studentName, rollNo, admissionNo, classId, sectionId, dob, bloodGroup, fatherName, schoolName, qrCodeData, viewUrl, downloadUrl, shareText). Pass ?format=svg to render or ?format=svg&download=1 to download.',
    requestBody: JSON.stringify(
      {
        studentId: '5cf9430c-78b6-4412-b467-1063cb2a9b1d',
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        idCard: {
          cardNumber: 'ID-ADM-1796490156676',
          session: '2026-27',
          validTill: '31 Mar 2027',
          studentName: 'Aman Yadav',
          rollNo: '01',
          className: 'Class 1',
          sectionName: 'A',
          schoolName: 'Delhi Public School',
          viewUrl: 'https://academy-setu.vercel.app/api/student/id-card?studentId=5cf9430c-78b6-4412-b467-1063cb2a9b1d&format=svg',
          downloadUrl: 'https://academy-setu.vercel.app/api/student/id-card?studentId=5cf9430c-78b6-4412-b467-1063cb2a9b1d&format=svg&download=1',
        },
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ error: 'Student not found' }, null, 2),
  },
  {
    id: 'student-admit-card',
    title: 'Student Admit Card — List, View, Download & Share',
    method: 'GET',
    path: '/api/student/admit-card',
    description:
      'Returns student Admit Cards filtered by session, exam, and optional subjectId/subject, with exam schedule (subjects), viewUrl, downloadUrl, and shareText. Pass ?admitCardId=...&format=svg to render or &download=1 to download.',
    requestBody: JSON.stringify(
      {
        studentId: '5cf9430c-78b6-4412-b467-1063cb2a9b1d',
        session: '2026-27',
        exam: '',
        subjectId: '',
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        session: '2026-27',
        exams: [
          { id: 'all', name: 'All Exams' },
          { id: 'card-uuid-1', name: 'Half Yearly Exam 2026' },
        ],
        count: 2,
        admitCards: [
          {
            id: 'card-uuid-1',
            admitCardNo: 'ADM-HY-ADM-1796490156676',
            examName: 'Half Yearly Exam 2026',
            examStartDate: '2026-10-12',
            examEndDate: '2026-10-16',
            viewUrl: 'https://academy-setu.vercel.app/api/student/admit-card?studentId=5cf9430c-78b6-4412-b467-1063cb2a9b1d&format=svg',
            downloadUrl: 'https://academy-setu.vercel.app/api/student/admit-card?studentId=5cf9430c-78b6-4412-b467-1063cb2a9b1d&format=svg&download=1',
          },
        ],
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ error: 'Student not found' }, null, 2),
  },
  {
    id: 'student-marksheet',
    title: 'Student Marksheet — List, View, Download & Share',
    method: 'GET',
    path: '/api/student/marksheet',
    description:
      'Returns student Marksheets / Progress Cards filtered by session, exam, and optional subjectId/subject, with subject-wise Scholastic marks, overall summary (overallMarks, maxMarks, percentage, rank, grade, performance), viewUrl, downloadUrl, and shareText.',
    requestBody: JSON.stringify(
      {
        studentId: '5cf9430c-78b6-4412-b467-1063cb2a9b1d',
        session: '2026-27',
        exam: '',
        subjectId: '',
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        session: '2026-27',
        exams: [
          { id: 'all', name: 'All Exams' },
          { id: 'ms-uuid-1', name: 'Half Yearly Exam 2026' },
          { id: 'ms-uuid-2', name: 'Annual Exam 2026' },
        ],
        count: 2,
        marksheets: [
          {
            id: 'ms-uuid-2',
            marksheetNo: 'MS-AN-ADM-1796490156676',
            examName: 'Annual Exam 2026',
            summary: { overallMarks: 724, maxMarks: 800, percentage: 90.5, rank: 1, grade: 'A1', performance: 'Excellent' },
            viewUrl: 'https://academy-setu.vercel.app/api/student/marksheet?studentId=5cf9430c-78b6-4412-b467-1063cb2a9b1d&format=svg',
            downloadUrl: 'https://academy-setu.vercel.app/api/student/marksheet?studentId=5cf9430c-78b6-4412-b467-1063cb2a9b1d&format=svg&download=1',
          },
        ],
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ error: 'Student not found' }, null, 2),
  },
  {
    id: 'student-settings-get',
    title: 'Student Settings — Get Notification & Update Preferences',
    method: 'GET',
    path: '/api/student/settings',
    description: 'Returns notificationsEnabled and appUpdateAlertEnabled for the student.',
    requestBody: JSON.stringify({ studentId: '5cf9430c-78b6-4412-b467-1063cb2a9b1d' }, null, 2),
    successResponse: JSON.stringify(
      {
        success: true,
        settings: { notificationsEnabled: true, appUpdateAlertEnabled: true },
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ success: false, error: 'Student not found' }, null, 2),
  },
  {
    id: 'student-settings-update',
    title: 'Student Settings — Update Preferences',
    method: 'PATCH',
    path: '/api/student/settings',
    description: 'Updates notificationsEnabled and appUpdateAlertEnabled for the student.',
    requestBody: JSON.stringify(
      {
        studentId: '5cf9430c-78b6-4412-b467-1063cb2a9b1d',
        notificationsEnabled: true,
        appUpdateAlertEnabled: true,
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        message: 'Settings updated successfully',
        settings: { notificationsEnabled: true, appUpdateAlertEnabled: true },
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ success: false, error: 'Student not found' }, null, 2),
  },
  {
    id: 'student-app-version',
    title: 'Student App Version — Check for Updates',
    method: 'GET',
    path: '/api/student/app-version',
    description: 'Checks latestVersion, minVersion, forceUpdate, updateAvailable, releaseNotes, and storeUrl for android or ios.',
    requestBody: JSON.stringify(
      { platform: 'android', currentVersion: '1.0.0', buildNumber: '1' },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        appVersion: {
          latestVersion: '1.0.1',
          minVersion: '1.0.0',
          forceUpdate: false,
          updateAvailable: true,
          releaseNotes: 'Bug fixes and performance improvements.',
          storeUrl: 'https://play.google.com/store/apps/details?id=com.academysetu.student',
        },
      },
      null,
      2
    ),
    errorResponse: JSON.stringify({ success: false, error: 'Invalid request' }, null, 2),
  },
]

export default function ApiDocsPage() {
  const [activeTab, setActiveTab] = useState<'teacher' | 'student'>('teacher')
  const [teacherModule, setTeacherModule] = useState<string>('All')
  const [studentModule, setStudentModule] = useState<string>('All')
  const [copiedKey, setCopiedKey] = useState<string | null>(null)
  const [tryBodies, setTryBodies] = useState<Record<string, string>>(() =>
    Object.fromEntries(API_ENDPOINTS.map(ep => [ep.id, ep.requestBody]))
  )
  const [liveResponses, setLiveResponses] = useState<Record<string, string>>({})
  const [loadingId, setLoadingId] = useState<string | null>(null)
  const [completedApis, setCompletedApis] = useState<Record<string, boolean>>({})
  const [apiNotes, setApiNotes] = useState<Record<string, string>>({})
  const [statusFilter, setStatusFilter] = useState<'all' | 'completed' | 'pending'>('all')

  useEffect(() => {
    try {
      const savedDone = localStorage.getItem('api_docs_completed')
      const savedNotes = localStorage.getItem('api_docs_notes')
      if (savedDone) setCompletedApis(JSON.parse(savedDone))
      if (savedNotes) setApiNotes(JSON.parse(savedNotes))
    } catch {
      // ignore storage errors
    }
  }, [])

  const toggleCompleted = (id: string) => {
    setCompletedApis(prev => {
      const next = { ...prev, [id]: !prev[id] }
      try {
        localStorage.setItem('api_docs_completed', JSON.stringify(next))
      } catch {}
      return next
    })
  }

  const updateNote = (id: string, note: string) => {
    setApiNotes(prev => {
      const next = { ...prev, [id]: note }
      try {
        localStorage.setItem('api_docs_notes', JSON.stringify(next))
      } catch {}
      return next
    })
  }

  const copyText = (key: string, text: string) => {
    navigator.clipboard.writeText(text)
    setCopiedKey(key)
    setTimeout(() => setCopiedKey(null), 1800)
  }

  const handleTryIt = async (ep: ApiEndpointDoc) => {
    setLoadingId(ep.id)
    try {
      let targetUrl = ep.path
      const fetchInit: RequestInit = {
        method: ep.method,
        headers: { 'Content-Type': 'application/json' },
      }
      if (ep.method === 'GET') {
        try {
          const parsed = JSON.parse(tryBodies[ep.id] || '{}')
          const qs = new URLSearchParams()
          Object.entries(parsed).forEach(([k, v]) => {
            if (v !== '' && v !== null && v !== undefined) qs.set(k, String(v))
          })
          const basePath = ep.path.split('?')[0]
          targetUrl = qs.toString() ? `${basePath}?${qs.toString()}` : basePath
        } catch {
          // keep ep.path
        }
      } else {
        fetchInit.body = tryBodies[ep.id]
      }
      const res = await fetch(targetUrl, fetchInit)
      const data = await res.json()
      setLiveResponses(prev => ({
        ...prev,
        [ep.id]: JSON.stringify(data, null, 2),
      }))
    } catch (err: any) {
      setLiveResponses(prev => ({
        ...prev,
        [ep.id]: JSON.stringify({ error: err?.message || 'Request failed' }, null, 2),
      }))
    } finally {
      setLoadingId(null)
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 p-6 md:p-10">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-teal-50 dark:bg-teal-950/60 text-teal-600 flex items-center justify-center">
              <Server className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-black tracking-tight">Auth API Reference</h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                All created API endpoints with Request, Response, Copy, and Live Testing
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-wrap self-start sm:self-auto">
            {(['all', 'completed', 'pending'] as const).map(st => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 rounded-xl text-[11px] font-bold border transition-colors cursor-pointer capitalize ${
                  statusFilter === st
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:bg-slate-100'
                }`}
              >
                {st === 'all'
                  ? `All (${API_ENDPOINTS.length})`
                  : st === 'completed'
                    ? `Completed (${API_ENDPOINTS.filter(e => completedApis[e.id]).length})`
                    : `Pending (${API_ENDPOINTS.filter(e => !completedApis[e.id]).length})`}
              </button>
            ))}
          </div>
        </div>

        {/* TABS: Teacher API | Student API */}
        <div className="flex items-center gap-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-2 shadow-sm w-fit">
          <button
            type="button"
            onClick={() => setActiveTab('teacher')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
              activeTab === 'teacher'
                ? 'bg-teal-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            Teacher API ({API_ENDPOINTS.filter(e => e.path.startsWith('/api/teacher')).length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('student')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
              activeTab === 'student'
                ? 'bg-teal-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            Student API ({API_ENDPOINTS.filter(e => e.path.startsWith('/api/student') || e.path.startsWith('/api/file')).length})
          </button>
        </div>

        {activeTab === 'teacher' && (
          <div className="flex flex-wrap items-center gap-2">
            {[
              { label: 'All', match: '' },
              { label: 'Auth', match: '/api/teacher/auth' },
              { label: 'Gate Pass', match: '/api/teacher/gate-pass' },
              { label: 'Academic Calendar', match: '/api/teacher/academic-calendar' },
              { label: 'Transport', match: '/api/teacher/transport' },
              { label: 'Notice Board', match: '/api/teacher/notices' },
              { label: 'Phonebook', match: '/api/teacher/phonebook' },
              { label: 'Fee Collection', match: '/api/teacher/fees-collection' },
              { label: 'Class & Section', match: '/api/teacher/classes|/api/teacher/sections' },
              { label: 'Students', match: '/api/teacher/students' },
              { label: 'Homework', match: '/api/teacher/homework' },
              { label: 'Attendance', match: '/api/teacher/attendance' },
              { label: 'My Attendance', match: '/api/teacher/attendance/my' },
              { label: 'Lesson Plans', match: '/api/teacher/lesson-plans' },
              { label: 'Timetable', match: '/api/teacher/timetable' },
              { label: 'Leave', match: '/api/teacher/leave' },
              { label: 'Student Leave', match: '/api/teacher/student-leave' },
              { label: 'Complaints', match: '/api/teacher/complaints' },
              { label: 'Feedback', match: '/api/teacher/feedback' },
              { label: 'Other Feedback', match: '/api/teacher/other-feedback|/api/teacher/other-concerns' },
              { label: 'Suggestions', match: '/api/teacher/suggestions' },
              { label: 'Profile', match: '/api/teacher/profile' },
              { label: 'Payment Verification', match: '/api/teacher/payment-verification' },
              { label: 'File Upload', match: '/api/teacher/file' },
              { label: 'Generate Marksheet', match: '/api/teacher/marksheet' },
              { label: 'Offline Test', match: '/api/teacher/offline-test' },
            ].map(mod => (
              <button
                key={mod.label}
                type="button"
                onClick={() => setTeacherModule(mod.label)}
                className={`px-3 py-1.5 rounded-xl text-[11px] font-bold border transition-colors cursor-pointer ${
                  teacherModule === mod.label
                    ? 'bg-teal-600 text-white border-teal-600'
                    : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:bg-slate-100'
                }`}
              >
                {mod.label}
              </button>
            ))}
          </div>
        )}

        {activeTab === 'student' && (
          <div className="flex items-center gap-1.5 flex-wrap">
            {[
              { label: 'All', match: '' },
              { label: 'Auth', match: '/api/student/auth' },
              { label: 'Homework', match: '/api/student/homework' },
              { label: 'Timetable', match: '/api/student/timetable' },
              { label: 'Lesson Plans', match: '/api/student/lesson-plans' },
              { label: 'Academic Calendar', match: '/api/student/academic-calendar' },
              { label: 'Offline Tests', match: '/api/student/offline-tests' },
              { label: 'Online Tests', match: '/api/student/online-tests' },
              { label: 'Transport', match: '/api/student/transport' },
              { label: 'Notice Board', match: '/api/student/notices' },
              { label: 'Study Material', match: '/api/student/study-material' },
              { label: 'Attendance', match: '/api/student/attendance' },
              { label: 'Leave', match: '/api/student/leave' },
              { label: 'My School', match: '/api/student/school' },
              { label: 'Dashboard', match: '/api/student/dashboard' },
              { label: 'Notifications', match: '/api/student/notifications' },
              { label: 'Fee Structure', match: '/api/student/fee-structure' },
              { label: 'Pay Fee', match: '/api/student/pay-fee' },
              { label: 'Transport Fee', match: '/api/student/transport-fee' },
              { label: 'Profile', match: '/api/student/profile' },
              { label: 'ID Card', match: '/api/student/id-card' },
              { label: 'Admit Card', match: '/api/student/admit-card' },
              { label: 'Marksheet', match: '/api/student/marksheet' },
              { label: 'Settings', match: '/api/student/settings|/api/student/app-version' },
              { label: 'Support', match: '/api/student/support' },
              { label: 'Complaints', match: '/api/student/complaints' },
              { label: 'Feedback', match: '/api/student/feedback' },
              { label: 'Other Feedback', match: '/api/student/other-feedback' },
              { label: 'Suggestions', match: '/api/student/suggestions' },
              { label: 'File Upload', match: '/api/student/file' },
            ].map(mod => (
              <button
                key={mod.label}
                type="button"
                onClick={() => setStudentModule(mod.label)}
                className={`px-3 py-1.5 rounded-xl text-[11px] font-bold border transition-colors cursor-pointer ${
                  studentModule === mod.label
                    ? 'bg-indigo-600 text-white border-indigo-600'
                    : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:bg-slate-100'
                }`}
              >
                {mod.label}
              </button>
            ))}
          </div>
        )}

        {API_ENDPOINTS.filter(ep => {
          if (statusFilter === 'completed' && !completedApis[ep.id]) return false
          if (statusFilter === 'pending' && completedApis[ep.id]) return false
          if (activeTab === 'student') {
            if (!ep.path.startsWith('/api/student') && !ep.path.startsWith('/api/file')) return false
            if (studentModule === 'All') return true
            if (studentModule === 'Auth') return ep.path.startsWith('/api/student/auth')
            if (studentModule === 'Homework') return ep.path.startsWith('/api/student/homework')
            if (studentModule === 'Timetable') return ep.path.startsWith('/api/student/timetable')
            if (studentModule === 'Lesson Plans') return ep.path.startsWith('/api/student/lesson-plans')
            if (studentModule === 'Academic Calendar') return ep.path.startsWith('/api/student/academic-calendar')
            if (studentModule === 'Offline Tests') return ep.path.startsWith('/api/student/offline-tests')
            if (studentModule === 'Online Tests') return ep.path.startsWith('/api/student/online-tests')
            if (studentModule === 'Transport') return ep.path.startsWith('/api/student/transport')
            if (studentModule === 'Notice Board') return ep.path.startsWith('/api/student/notices')
            if (studentModule === 'Study Material') return ep.path.startsWith('/api/student/study-material')
            if (studentModule === 'Attendance') return ep.path.startsWith('/api/student/attendance')
            if (studentModule === 'Leave') return ep.path.startsWith('/api/student/leave')
            if (studentModule === 'My School') return ep.path.startsWith('/api/student/school')
            if (studentModule === 'Dashboard') return ep.path.startsWith('/api/student/dashboard')
            if (studentModule === 'Notifications') return ep.path.startsWith('/api/student/notifications')
            if (studentModule === 'Fee Structure') return ep.path.startsWith('/api/student/fee-structure')
            if (studentModule === 'Pay Fee') return ep.path.startsWith('/api/student/pay-fee') || ep.path.startsWith('/api/student/paid-fee-log')
            if (studentModule === 'Transport Fee') return ep.path.startsWith('/api/student/transport-fee')
            if (studentModule === 'Profile') return ep.path.startsWith('/api/student/profile')
            if (studentModule === 'ID Card') return ep.path.startsWith('/api/student/id-card')
            if (studentModule === 'Admit Card') return ep.path.startsWith('/api/student/admit-card')
            if (studentModule === 'Marksheet') return ep.path.startsWith('/api/student/marksheet')
            if (studentModule === 'Settings') {
              return ep.path.startsWith('/api/student/settings') || ep.path.startsWith('/api/student/app-version')
            }
            if (studentModule === 'Support') return ep.path.startsWith('/api/student/support')
            if (studentModule === 'Complaints') return ep.path.startsWith('/api/student/complaints')
            if (studentModule === 'Feedback') return ep.path.startsWith('/api/student/feedback')
            if (studentModule === 'Other Feedback') return ep.path.startsWith('/api/student/other-feedback')
            if (studentModule === 'Suggestions') return ep.path.startsWith('/api/student/suggestions')
            if (studentModule === 'File Upload') return ep.path.startsWith('/api/student/file') || ep.path.startsWith('/api/file')
            return true
          }
          if (!ep.path.startsWith('/api/teacher')) return false
          if (teacherModule === 'All') return true
          if (teacherModule === 'Auth') return ep.path.startsWith('/api/teacher/auth')
          if (teacherModule === 'Gate Pass') return ep.path.startsWith('/api/teacher/gate-pass')
          if (teacherModule === 'Academic Calendar') return ep.path.startsWith('/api/teacher/academic-calendar')
          if (teacherModule === 'Transport') return ep.path.startsWith('/api/teacher/transport')
          if (teacherModule === 'Notice Board') return ep.path.startsWith('/api/teacher/notices')
          if (teacherModule === 'Phonebook') return ep.path.startsWith('/api/teacher/phonebook')
          if (teacherModule === 'Fee Collection') return ep.path.startsWith('/api/teacher/fees-collection')
          if (teacherModule === 'Class & Section') {
            return ep.path.startsWith('/api/teacher/classes') || ep.path.startsWith('/api/teacher/sections')
          }
          if (teacherModule === 'Students') return ep.path.startsWith('/api/teacher/students')
          if (teacherModule === 'Homework') return ep.path.startsWith('/api/teacher/homework')
          if (teacherModule === 'Attendance') return ep.path.startsWith('/api/teacher/attendance') && !ep.path.startsWith('/api/teacher/attendance/my')
          if (teacherModule === 'My Attendance') return ep.path.startsWith('/api/teacher/attendance/my')
          if (teacherModule === 'Lesson Plans') return ep.path.startsWith('/api/teacher/lesson-plans')
          if (teacherModule === 'Timetable') return ep.path.startsWith('/api/teacher/timetable')
          if (teacherModule === 'Leave') return ep.path.startsWith('/api/teacher/leave')
          if (teacherModule === 'Student Leave') return ep.path.startsWith('/api/teacher/student-leave')
          if (teacherModule === 'Complaints') return ep.path.startsWith('/api/teacher/complaints')
          if (teacherModule === 'Feedback') return ep.path.startsWith('/api/teacher/feedback')
          if (teacherModule === 'Other Feedback') return ep.path.startsWith('/api/teacher/other-feedback') || ep.path.startsWith('/api/teacher/other-concerns')
          if (teacherModule === 'Suggestions') return ep.path.startsWith('/api/teacher/suggestions')
          if (teacherModule === 'Profile') return ep.path.startsWith('/api/teacher/profile')
          if (teacherModule === 'Payment Verification') return ep.path.startsWith('/api/teacher/payment-verification')
          if (teacherModule === 'File Upload') return ep.path.startsWith('/api/teacher/file')
          if (teacherModule === 'Generate Marksheet') return ep.path.startsWith('/api/teacher/marksheet')
          if (teacherModule === 'Offline Test') return ep.path.startsWith('/api/teacher/offline-test')
          return true
        }).map(ep => {
          const origin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000'
          const fullUrl = `${origin}${ep.path}`
          let curlCmd = `curl -X ${ep.method} "${fullUrl}" -H "Content-Type: application/json" -d '${tryBodies[ep.id].replace(/\s+/g, ' ')}'`
          if (ep.method === 'GET') {
            try {
              const parsed = JSON.parse(tryBodies[ep.id] || '{}')
              const qs = new URLSearchParams()
              Object.entries(parsed).forEach(([k, v]) => {
                if (v !== '' && v !== null && v !== undefined) qs.set(k, String(v))
              })
              const baseUrl = fullUrl.split('?')[0]
              const target = qs.toString() ? `${baseUrl}?${qs.toString()}` : baseUrl
              curlCmd = `curl -X GET "${target}"`
            } catch {
              curlCmd = `curl -X GET "${fullUrl}"`
            }
          }

          return (
            <div
              key={ep.id}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm space-y-5"
            >
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="px-2.5 py-0.5 rounded-lg text-[11px] font-black bg-emerald-100 text-emerald-800">
                      {ep.method}
                    </span>
                    <code className="text-sm font-mono font-bold text-slate-800 dark:text-slate-100">
                      {ep.path}
                    </code>
                  </div>
                  <h2 className="text-base font-bold">{ep.title}</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{ep.description}</p>
                </div>

                <div className="flex items-center gap-2 flex-wrap shrink-0">
                  <button
                    type="button"
                    onClick={() => toggleCompleted(ep.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                      completedApis[ep.id]
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-emerald-50'
                    }`}
                  >
                    {completedApis[ep.id] ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Circle className="w-3.5 h-3.5" />}
                    {completedApis[ep.id] ? 'Completed' : 'Mark Completed'}
                  </button>
                  <button
                    type="button"
                    onClick={() => copyText(`${ep.id}-url`, fullUrl)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 cursor-pointer"
                  >
                    {copiedKey === `${ep.id}-url` ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    Copy URL
                  </button>
                  <button
                    type="button"
                    onClick={() => copyText(`${ep.id}-curl`, curlCmd)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 cursor-pointer"
                  >
                    {copiedKey === `${ep.id}-curl` ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Code2 className="w-3.5 h-3.5" />}
                    Copy cURL
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-2 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2">
                <StickyNote className="w-4 h-4 text-amber-500 shrink-0" />
                <input
                  type="text"
                  value={apiNotes[ep.id] || ''}
                  onChange={e => updateNote(ep.id, e.target.value)}
                  placeholder="Add implementation note / remark for this API..."
                  className="w-full bg-transparent text-xs text-slate-700 dark:text-slate-200 placeholder:text-slate-400 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {/* Request */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-black uppercase tracking-wider text-slate-500">
                      Request Body (JSON)
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => copyText(`${ep.id}-req`, tryBodies[ep.id])}
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-teal-600 hover:underline cursor-pointer"
                      >
                        {copiedKey === `${ep.id}-req` ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                        Copy Request
                      </button>
                      <button
                        type="button"
                        onClick={() => handleTryIt(ep)}
                        disabled={loadingId === ep.id}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-teal-600 hover:bg-teal-700 text-white cursor-pointer disabled:opacity-50"
                      >
                        <Play className="w-3 h-3" />
                        {loadingId === ep.id ? 'Sending...' : 'Test API'}
                      </button>
                    </div>
                  </div>
                  <textarea
                    value={tryBodies[ep.id]}
                    onChange={e => setTryBodies(prev => ({ ...prev, [ep.id]: e.target.value }))}
                    rows={7}
                    className="w-full font-mono text-xs bg-slate-900 text-emerald-300 p-3.5 rounded-xl border border-slate-800 outline-none focus:border-teal-500"
                  />
                </div>

                {/* Response */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-black uppercase tracking-wider text-slate-500 flex items-center gap-1">
                      <ArrowRight className="w-3 h-3 text-teal-600" />
                      {liveResponses[ep.id] ? 'Live Response' : 'Example Success Response'}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        copyText(`${ep.id}-res`, liveResponses[ep.id] || ep.successResponse)
                      }
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-teal-600 hover:underline cursor-pointer"
                    >
                      {copiedKey === `${ep.id}-res` ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                      Copy Response
                    </button>
                  </div>
                  <pre className="font-mono text-xs bg-slate-900 text-sky-300 p-3.5 rounded-xl border border-slate-800 overflow-x-auto max-h-48">
                    {liveResponses[ep.id] || ep.successResponse}
                  </pre>
                </div>
              </div>

              <div className="bg-rose-50 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900 rounded-xl p-3 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-black uppercase tracking-wider text-rose-700 dark:text-rose-400">
                    Example Error Response
                  </span>
                  <button
                    type="button"
                    onClick={() => copyText(`${ep.id}-err`, ep.errorResponse)}
                    className="inline-flex items-center gap-1 text-[10px] font-bold text-rose-700 hover:underline cursor-pointer"
                  >
                    {copiedKey === `${ep.id}-err` ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                    Copy
                  </button>
                </div>
                <pre className="font-mono text-[11px] text-rose-800 dark:text-rose-300 overflow-x-auto">
                  {ep.errorResponse}
                </pre>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
