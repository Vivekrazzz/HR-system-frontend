import AdminDashboard from '../components/AdminDashboard';
import EmployeeDashboard from '../components/EmployeeDashboard';

const DashboardHome = () => {
    const role = localStorage.getItem('role');

    if (!role) {
        return <div style={{ padding: '2rem', textAlign: 'center' }}>Loading your workspace...</div>;
    }

    if (role === 'admin') {
        return <AdminDashboard />;
    }

    return <EmployeeDashboard />;
};

export default DashboardHome;
