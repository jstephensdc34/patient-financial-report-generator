import { Navigate, useParams } from 'react-router-dom';

// Preserve existing bookmarks while keeping one canonical verification report.
const BenefitsOutputCompact = () => {
  const { id } = useParams<{ id: string }>();
  return <Navigate to={id ? `/verification/${id}/output` : '/'} replace />;
};

export default BenefitsOutputCompact;
