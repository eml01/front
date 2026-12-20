import React from 'react';
import { useParams } from 'react-router-dom';
import CategoriesListPage from './pages/CategoriesListPage';
import CategoryDetailsPage from './pages/CategoryDetailsPage';

const ArchivedAttributes: React.FC = () => {
  const { id } = useParams<{ id?: string }>();

  return id ? <CategoryDetailsPage /> : <CategoriesListPage />;
};

export default ArchivedAttributes;
