import { Link } from 'react-router-dom';
import Button from '../components/common/Button';

const NotFoundPage = () => {
  return (
    <div style={{ minHeight: '70vh', display: 'grid', placeItems: 'center', textAlign: 'center' }}>
      <div>
        <div className="mono text-muted" style={{ fontSize: '0.9rem' }}>
          404
        </div>
        <h2 style={{ fontSize: '1.75rem', margin: '8px 0' }}>Page not found</h2>
        <p className="text-secondary mb-4">
          The page you are looking for does not exist in SmartStock AI.
        </p>
        <Link to="/">
          <Button>Return to Home</Button>
        </Link>
      </div>
    </div>
  );
};

export default NotFoundPage;

