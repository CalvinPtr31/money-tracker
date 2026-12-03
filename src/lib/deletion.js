// Returns undefined once deleted, '' if the user backed out, or an error message.
export async function deleteEverything(client, user, choice, { password, confirm }, askUser) {
  if (confirm !== 'HAPUS') return 'Ketik HAPUS (huruf besar) untuk konfirmasi.'
  if (!askUser()) return ''
  // Signing in again proves the password; the database requires that it just happened.
  const signIn = await client.auth.signInWithPassword({ email: user.email, password })
  if (signIn.error) return signIn.error.code === 'invalid_credentials' ? 'Password salah.' : signIn.error.message
  if (choice === 'account') {
    const photo = await client.storage.from('avatars').remove([`${user.id}/avatar`])
    if (photo.error) return photo.error.message
  }
  const { error } = await client.rpc(choice === 'account' ? 'delete_my_account' : 'delete_my_data')
  if (error) return error.message
  if (choice === 'account') await client.auth.signOut({ scope: 'local' })
}
