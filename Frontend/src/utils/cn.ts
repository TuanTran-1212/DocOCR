type ClassValue = string | false | null | undefined
// dùng để nối các className lại với nhau, bỏ qua các giá trị false
export function cn(...classes: ClassValue[]): string {
  return classes.filter(Boolean).join(' ')
}
