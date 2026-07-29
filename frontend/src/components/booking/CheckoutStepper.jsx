const defaultSteps = ['Căn', 'Khách', 'Cọc', 'Thanh toán'];

const CheckoutStepper = ({ currentStep, steps = defaultSteps, showLabels = false }) => {
  if (currentStep === 'success') return null;

  return (
    <div className="flex items-center justify-center gap-2">
      {steps.map((label, index) => {
        const stepNumber = index + 1;
        const active = Number(currentStep) >= stepNumber;
        return (
          <div key={label} className="flex items-center gap-2">
            <div className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold ${active ? 'bg-primary text-on-primary' : 'border border-outline-variant bg-surface-container text-on-surface-variant'}`}>
              {stepNumber}
            </div>
            {showLabels ? <span className="hidden text-xs font-bold text-on-surface-variant sm:inline">{label}</span> : null}
            {index < steps.length - 1 ? <div className={`h-0.5 w-6 md:w-12 ${Number(currentStep) > stepNumber ? 'bg-primary' : 'bg-outline-variant'}`} /> : null}
          </div>
        );
      })}
    </div>
  );
};

export default CheckoutStepper;
