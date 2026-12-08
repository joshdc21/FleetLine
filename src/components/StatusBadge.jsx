import { USER_STATUS } from '../utils/usersData'

function StatusBadge({ status }) {
  const isActive = status === USER_STATUS.ACTIVE
  return (
    <span className={`status-badge${isActive ? ' status-badge--active' : ' status-badge--inactive'}`}>
      {status}
    </span>
  )
}

export default StatusBadge