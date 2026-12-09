import { Toaster as Sonner, type ToasterProps } from 'sonner';

function Toaster({ ...props }: ToasterProps) {
  return (
    <Sonner
      theme="light"
      richColors
      position="top-right"
      className="toaster group"
      {...props}
    />
  );
}

export { Toaster };
