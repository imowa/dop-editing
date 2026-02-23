const Spinner = ({ size = 'md' }) => {
    const sizes = { sm: 'w-3.5 h-3.5', md: 'w-5 h-5', lg: 'w-8 h-8' };
    return (
        <div className={`${sizes[size]} relative`}>
            <div className={`${sizes[size]} rounded-full border-2 border-white/10 border-t-violet-500 animate-spin`} />
        </div>
    );
};
export default Spinner;
