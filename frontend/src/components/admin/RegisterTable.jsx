import { useState } from 'react';

const RegisterTable = ({ registers, onDelete, onExpand, expandedId, expandedContent }) => {
    return (
        <div className="bg-white rounded-lg shadow overflow-hidden">
            <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                    <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Register #</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Customer Name</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                        <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                    </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                    {registers.map((reg) => (
                        <>
                            <tr
                                key={reg.id}
                                className={`hover:bg-gray-50 cursor-pointer ${expandedId === reg.id ? 'bg-blue-50' : ''}`}
                                onClick={() => onExpand && onExpand(reg.id)}
                            >
                                <td className="px-6 py-4 whitespace-nowrap font-medium text-gray-900">{reg.register_number}</td>
                                <td className="px-6 py-4 whitespace-nowrap text-gray-500">{reg.customer_name}</td>
                                <td className="px-6 py-4 whitespace-nowrap text-gray-500">{reg.session_date}</td>
                                <td className="px-6 py-4 whitespace-nowrap">
                                    <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${reg.is_active ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                                        }`}>
                                        {reg.is_active ? 'Active' : 'Inactive'}
                                    </span>
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                    <button
                                        onClick={(e) => { e.stopPropagation(); onDelete(reg.id); }}
                                        className="text-red-600 hover:text-red-900"
                                    >
                                        Disable
                                    </button>
                                </td>
                            </tr>
                            {expandedId === reg.id && (
                                <tr key={`expand-${reg.id}`}>
                                    <td colSpan="5" className="p-0">
                                        {expandedContent}
                                    </td>
                                </tr>
                            )}
                        </>
                    ))}
                </tbody>
            </table>
        </div>
    );
};

export default RegisterTable;
