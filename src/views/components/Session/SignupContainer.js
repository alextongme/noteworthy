import { connect } from 'react-redux';
import { signup, startDemo, clearSessionErrors } from '../../../state/actions/session';
import SignupForm from './SignupForm.jsx';

const mapStateToProps = ({ errors }) => {
    return {
        errors: errors.session
    }
}

const mapDispatchToProps = (dispatch) => {
    return {
        startDemo: () => dispatch(startDemo()),
        signup: (user) => dispatch(signup(user)),
        clearSessionErrors: () => dispatch(clearSessionErrors())
    }
}

export default connect(mapStateToProps, mapDispatchToProps)(SignupForm)