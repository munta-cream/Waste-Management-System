import React from 'react';
import { useQuery } from 'react-query';
import LoadingSpinner from '../../components/Common/LoadingSpinner';
import { employeeAPI } from '../../services/api';
import CollectorDashboard from './CollectorDashboard';
import SorterDashboard from './SorterDashboard';
import ListerDashboard from './ListerDashboard';
import MonitorDashboard from './MonitorDashboard';

const EmployeeDashboard: React.FC = () => {
  const { data, isLoading, error } = useQuery('employee-profile', () => employeeAPI.getProfile());

  if (isLoading) return <LoadingSpinner />;
  if (error) return <div>Error loading employee profile</div>;

  // employeeAPI already returns plain JSON, so we don’t need to look under `.data`
  const employeeType = (data?.employee_type || data?.employee?.employee_type || '').toLowerCase();

  switch (employeeType) {
    case 'collector':
      return <CollectorDashboard />;
    case 'sorter':
      return <SorterDashboard />;
    case 'lister':
      return <ListerDashboard />;
    case 'monitor':
      return <MonitorDashboard />;
    default:
      return <div>Unknown employee type: {employeeType}</div>;
  }
};

export default EmployeeDashboard;
