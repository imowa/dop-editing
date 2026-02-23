import { useNavigate } from 'react-router-dom';

const TemplateGrid = ({ templates, onDelete }) => {
    const navigate = useNavigate();

    return (
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {templates.map((template) => (
                <div key={template.id} className="bg-white rounded-lg shadow overflow-hidden group">
                    <div className="aspect-w-3 aspect-h-2 bg-gray-200">
                        <img
                            src={`/uploads/templates/${template.filename}`}
                            alt={template.name}
                            className="w-full h-full object-cover transition-transform group-hover:scale-105"
                        />
                    </div>
                    <div className="p-4">
                        <h3 className="font-semibold text-lg mb-2 truncate">{template.name}</h3>
                        <div className="flex justify-between items-center mt-4">
                            <button
                                onClick={() => navigate(`/admin/templates/${template.id}/slots`)}
                                className="text-blue-600 hover:text-blue-800 text-sm font-medium"
                            >
                                Define Slots
                            </button>
                            <button
                                onClick={() => onDelete(template.id)}
                                className="text-red-600 hover:text-red-900 text-sm font-medium"
                            >
                                Delete
                            </button>
                        </div>
                    </div>
                </div>
            ))}
        </div>
    );
};

export default TemplateGrid;
