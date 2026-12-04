import Icon from './Icon.jsx'

function Avatar({ url, position, large }) {
  return (
    <span className={large ? 'avatar large' : 'avatar'}>
      {url ? <img src={url} alt="" style={position && { objectPosition: `${position.x}% ${position.y}%` }} /> : <Icon name="account" />}
    </span>
  )
}

export default Avatar
