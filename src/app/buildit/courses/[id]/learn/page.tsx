import { Suspense } from 'react';
import { BuildItLearn } from '@/components/buildit/BuildItLearn';
export default function Page(){ return <Suspense fallback={<div className='min-h-screen page-bg' />}><BuildItLearn /></Suspense>; }
