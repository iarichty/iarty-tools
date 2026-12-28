import HelmetContainer from '@/components/HelmetContainer';
import Landing from '@/landing/Landing';

export default function Home() {
    return (
        <>
            <HelmetContainer title="IARTY Tools — Social Media Analytics & Utilities" path="/" />
            <Landing />
        </>
    );
}
