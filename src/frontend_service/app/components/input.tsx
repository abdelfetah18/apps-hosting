interface InputProps {
    name: string;
    type: React.HTMLInputTypeAttribute;
    value: string;
    onValueChange: (value: string) => void;
    placeholder: string;
    error?: string;
}

export default function Input({ name, type, value, onValueChange, placeholder = "", error }: InputProps) {
    return (
        <div className="h-fit grow flex flex-col gap-2">
            <input
                name={name}
                type={type}
                placeholder={placeholder}
                className={`w-full border rounded-lg px-4 py-2 text-sm ${error ? "border-red-300" : "border-gray-300"}`}
                value={value}
                onChange={(ev) => onValueChange(ev.target.value)}
            />
            <div className="text-red-600 text-xs">{error}</div>
        </div>
    )
}