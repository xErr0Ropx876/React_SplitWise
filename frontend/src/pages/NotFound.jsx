import React from 'react';
import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center">
      <h1 className="text-5xl font-bold text-indigo-600">404</h1>
      <p className="text-lg font-semibold mt-2">Page not found</p>
      <p className="text-sm text-slate-500 mt-1">
        The page you are looking for does not exist.
      </p>
      <Link
        to="/dashboard"
        className="mt-6 px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-medium"
      >
        Go to Dashboard
      </Link>
    </div>
  );
}
