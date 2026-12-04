import React, { useEffect, useState } from 'react';
import { employeeAPI } from '../../services/api';
import { Box, Card, CardContent, Typography, Grid, Chip, Button } from '@mui/material';
import LoadingSpinner from '../../components/Common/LoadingSpinner';

const LeaveApprovals: React.FC = () => {
  const [requests, setRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      const res = await employeeAPI.getLeaveApprovals();
      setRequests(res || []);
      setLoading(false);
    };
    load();
  }, []);

  const approve = async (id: number) => {
    await employeeAPI.approveLeave(id);
    setRequests(prev => prev.filter(r => r.id !== id));
  };

  const reject = async (id: number) => {
    await employeeAPI.rejectLeave(id);
    setRequests(prev => prev.filter(r => r.id !== id));
  };

  if (loading) return <LoadingSpinner />;

  return (
    <Box>
      <Typography variant="h5" mb={2}>Leave Approvals</Typography>
      <Grid container spacing={2}>
        {requests.map((request) => (
          <Grid item xs={12} md={6} key={request.id}>
            <Card>
              <CardContent>
                <Typography variant="subtitle1">{request.employee_name} • {request.leave_type}</Typography>
                <Typography variant="body2">{request.start_date} → {request.end_date}</Typography>
                <Typography variant="body2">Reason: {request.reason}</Typography>
                <Box mt={1} mb={1}><Chip label={request.status} size="small" color={request.status==='approved' ? 'success' : request.status==='rejected' ? 'error' : 'default'} /></Box>
                {request.status === 'pending' && (
                  <Box display="flex" gap={1}>
                    <Button size="small" variant="contained" onClick={() => approve(request.id)}>Approve</Button>
                    <Button size="small" color="error" onClick={() => reject(request.id)}>Reject</Button>
                  </Box>
                )}
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>
    </Box>
  );
};

export default LeaveApprovals;
