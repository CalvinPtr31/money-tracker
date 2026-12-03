import Icon from './Icon.jsx'

function Avatar({ url, large }) {
  return (
    <span className={large ? 'avatar large' : 'avatar'}>
      {url ? <img src={url} alt="" /> : <Icon name="account" />}
    </span>
  )
}

export default Avatar
