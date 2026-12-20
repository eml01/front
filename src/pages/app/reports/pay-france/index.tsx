import FrancePayrollGate from './components/FrancePayrollGate';
import ContainerView from '@/layouts/ContainerView';
import { IDepartment } from '@/types/department.model';
import React from 'react';
import { Route, Switch, useRouteMatch } from 'react-router-dom';
import PayFranceIndex from './PayFranceIndex';
import PayFrancePeriodDetail from './PayFrancePeriodDetail';
import EmployeeDetail from './employee/EmployeeDetail';

interface Props {
	department?: IDepartment;
}

const AppReportsPayFrance: React.FC<Props> = ({ department }) => {
	const { path } = useRouteMatch();

	return (
		<FrancePayrollGate><Switch>
			<Route exact path={path}>
				<ContainerView>
					<PayFranceIndex />
				</ContainerView>
			</Route>
			<Route path={`${path}/:id/employee/:eid`}>
				<ContainerView>
					<EmployeeDetail />
				</ContainerView>
			</Route>
			<Route path={`${path}/:id`}>
				<ContainerView>
					<PayFrancePeriodDetail />
				</ContainerView>
			</Route>
		</Switch></FrancePayrollGate>
	);
};

export default AppReportsPayFrance;
