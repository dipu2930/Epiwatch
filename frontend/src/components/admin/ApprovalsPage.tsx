import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { usersApi } from '../../services/api';
import toast from 'react-hot-toast';
import { PageHeader, Card, CardBody, Badge, Skeleton } from '../ui';

export default function ApprovalsPage() {
  const qc = useQueryClient();

  const { data: pendingUsers = [], isLoading } = useQuery({
    queryKey: ['pending-users'],
    queryFn: usersApi.pending,
  });

  const approveMut = useMutation({
    mutationFn: usersApi.approve,
    onSuccess: () => {
      toast.success('Account approved successfully.');
      qc.invalidateQueries({ queryKey: ['pending-users'] });
    },
    onError: () => toast.error('Failed to approve account.'),
  });

  const rejectMut = useMutation({
    mutationFn: usersApi.reject,
    onSuccess: () => {
      toast.success('Application rejected and purged.');
      qc.invalidateQueries({ queryKey: ['pending-users'] });
    },
    onError: () => toast.error('Failed to reject application.'),
  });

  return (
    <div style={{ padding: 24 }}>
      <PageHeader 
        title="Access Approvals" 
        sub="VERIFY HEALTHCARE PROFESSIONAL REGISTRATIONS" 
      />

      <Card>
        <CardBody style={{ padding: 0 }}>
          {isLoading ? (
            <div style={{ padding: 24 }}>
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} style={{ marginBottom: 16 }}>
                  <Skeleton height={40} />
                </div>
              ))}
            </div>
          ) : pendingUsers.length === 0 ? (
            <div style={{ padding: 48, textAlign: 'center', color: '#4d7d96', fontFamily: 'IBM Plex Mono' }}>
              No pending registrations.
            </div>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
              <thead>
                <tr style={{ background: 'rgba(0,229,255,0.03)', borderBottom: '1px solid rgba(0,229,255,0.1)' }}>
                  <th style={{ padding: '16px 24px', color: '#8eafc0', fontSize: 11, fontFamily: 'IBM Plex Mono', textTransform: 'uppercase', letterSpacing: 1 }}>Applicant</th>
                  <th style={{ padding: '16px 24px', color: '#8eafc0', fontSize: 11, fontFamily: 'IBM Plex Mono', textTransform: 'uppercase', letterSpacing: 1 }}>Organization</th>
                  <th style={{ padding: '16px 24px', color: '#8eafc0', fontSize: 11, fontFamily: 'IBM Plex Mono', textTransform: 'uppercase', letterSpacing: 1 }}>Medical License</th>
                  <th style={{ padding: '16px 24px', color: '#8eafc0', fontSize: 11, fontFamily: 'IBM Plex Mono', textTransform: 'uppercase', letterSpacing: 1 }}>Applied On</th>
                  <th style={{ padding: '16px 24px', textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {pendingUsers.map((user: any) => (
                  <tr key={user.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.03)' }}>
                    <td style={{ padding: '16px 24px' }}>
                      <div style={{ fontWeight: 500, color: '#e8f4f8', fontSize: 14 }}>{user.name}</div>
                      <div style={{ color: '#4d7d96', fontSize: 12 }}>{user.email}</div>
                    </td>
                    <td style={{ padding: '16px 24px' }}>
                      <div style={{ color: '#e8f4f8', fontSize: 13 }}>{user.organization || '—'}</div>
                      <div style={{ color: '#4d7d96', fontSize: 12 }}>{user.designation || '—'}</div>
                    </td>
                    <td style={{ padding: '16px 24px', color: '#00e5ff', fontFamily: 'IBM Plex Mono', fontSize: 13 }}>
                      {user.medical_license || 'Unspecified'}
                    </td>
                    <td style={{ padding: '16px 24px', color: '#8eafc0', fontSize: 13 }}>
                      {new Date(user.created_at).toLocaleDateString()}
                    </td>
                    <td style={{ padding: '16px 24px', textAlign: 'right', display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                      <motion.button 
                        whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
                        onClick={() => approveMut.mutate(user.id)}
                        disabled={approveMut.isPending || rejectMut.isPending}
                        style={{ padding: '6px 12px', background: 'rgba(57,255,143,0.1)', border: '1px solid #39ff8f', borderRadius: 4, color: '#39ff8f', fontSize: 12, fontFamily: 'IBM Plex Mono', cursor: 'pointer' }}
                      >
                        APPROVE
                      </motion.button>
                      <motion.button 
                        whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
                        onClick={() => {
                          if (window.confirm(`Are you sure you want to permanently reject ${user.name}?`)) {
                            rejectMut.mutate(user.id);
                          }
                        }}
                        disabled={approveMut.isPending || rejectMut.isPending}
                        style={{ padding: '6px 12px', background: 'rgba(255,61,90,0.1)', border: '1px solid #ff3d5a', borderRadius: 4, color: '#ff3d5a', fontSize: 12, fontFamily: 'IBM Plex Mono', cursor: 'pointer' }}
                      >
                        REJECT
                      </motion.button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
