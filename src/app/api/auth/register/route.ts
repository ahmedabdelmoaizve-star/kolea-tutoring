import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword, createSession } from "@/lib/auth";
import { saveUpload } from "@/lib/upload";
import { INSTITUTIONS, ACADEMIC_YEARS } from "@/lib/constants";

export async function POST(req: NextRequest) {
  try {
    const form = await req.formData();
    const role = String(form.get("role") || "").toUpperCase();
    const email = String(form.get("email") || "").toLowerCase().trim();
    const password = String(form.get("password") || "");
    const firstName = String(form.get("firstName") || "").trim();
    const lastName = String(form.get("lastName") || "").trim();
    const dob = String(form.get("dateOfBirth") || "");
    const institution = String(form.get("institution") || "");
    const academicYear = String(form.get("academicYear") || "");
    const photo = form.get("photo") as File | null;

    if (!["STUDENT", "TEACHER"].includes(role)) return NextResponse.json({ error: "INVALID_ROLE" }, { status: 400 });
    if (!email || !password || password.length < 6) return NextResponse.json({ error: "INVALID_CREDENTIALS" }, { status: 400 });
    if (!firstName || !lastName || !dob || !institution || !academicYear) return NextResponse.json({ error: "MISSING_FIELDS" }, { status: 400 });
    if (!INSTITUTIONS.includes(institution as any) || !ACADEMIC_YEARS.includes(academicYear as any)) {
      return NextResponse.json({ error: "INVALID_SCHOOL_OR_YEAR" }, { status: 400 });
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) return NextResponse.json({ error: "EMAIL_EXISTS" }, { status: 409 });

    let photoUrl: string | null = null;
    if (photo && photo.size > 0) {
      const saved = await saveUpload(photo, "photos");
      photoUrl = saved.url;
    }

    if (role === "TEACHER") {
      const subjectIds = form.getAll("subjects").map(String).filter(Boolean);
      const transcript = form.get("transcript") as File | null;
      if (subjectIds.length === 0) return NextResponse.json({ error: "NO_SUBJECTS" }, { status: 400 });
      if (!transcript || transcript.size === 0) return NextResponse.json({ error: "NO_TRANSCRIPT" }, { status: 400 });

      const validSubjects = await prisma.subject.findMany({ where: { id: { in: subjectIds } } });
      if (validSubjects.length !== subjectIds.length) return NextResponse.json({ error: "INVALID_SUBJECT" }, { status: 400 });

      const savedTranscript = await saveUpload(transcript, "transcripts");
      const user = await prisma.user.create({
        data: {
          email,
          passwordHash: await hashPassword(password),
          role: "TEACHER",
          status: "PENDING",
          teacherProfile: {
            create: {
              firstName,
              lastName,
              dateOfBirth: new Date(dob),
              institution,
              academicYear,
              photoUrl,
              subjects: { create: subjectIds.map((sid) => ({ subjectId: sid })) },
              transcripts: {
                create: subjectIds.map((sid) => ({
                  subjectId: sid,
                  fileUrl: savedTranscript.url,
                  fileName: savedTranscript.fileName,
                  status: "PENDING",
                })),
              },
            },
          },
        },
      });
      // do not auto-login pending teacher
      return NextResponse.json({ ok: true, pending: true, role: user.role });
    }

    // STUDENT
    const user = await prisma.user.create({
      data: {
        email,
        passwordHash: await hashPassword(password),
        role: "STUDENT",
        status: "ACTIVE",
        studentProfile: {
          create: {
            firstName,
            lastName,
            dateOfBirth: new Date(dob),
            institution,
            academicYear,
            photoUrl,
          },
        },
      },
    });
    await createSession({ userId: user.id, role: "STUDENT", status: user.status, email: user.email });
    return NextResponse.json({ ok: true, role: "STUDENT" });
  } catch (e: any) {
    if (e?.message === "INVALID_FILE_TYPE" || e?.message === "FILE_TOO_LARGE") {
      return NextResponse.json({ error: e.message }, { status: 400 });
    }
    console.error(e);
    return NextResponse.json({ error: "SERVER_ERROR" }, { status: 500 });
  }
}
