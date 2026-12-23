import { Suspense } from 'react';
import { BuildItCourse } from '@/components/buildit/BuildItCourse';
export default function Page(){ return <Suspense fallback={<div className='min-h-screen page-bg' />}><BuildItCourse /></Suspense>; }
