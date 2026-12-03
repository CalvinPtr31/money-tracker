function Button({ variant, type = 'button', ...props }) {
  return <button type={type} className={variant} {...props} />
}

export default Button
