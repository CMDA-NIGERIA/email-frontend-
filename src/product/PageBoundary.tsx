import { Component,type ErrorInfo,type ReactNode } from 'react';
import { RefreshCw } from 'lucide-react';
import { Button } from './ui';
export class PageBoundary extends Component<{children:ReactNode},{failed:boolean}> {
 state={failed:false};
 static getDerivedStateFromError(){return {failed:true};}
 componentDidCatch(_error:Error,_info:ErrorInfo){/* Deliberately exclude contact/message content from logs. */}
 render(){return this.state.failed?<section className="panel error-view" role="alert"><h3>This page couldn’t be shown</h3><p>Your saved work is safe. Reload the page, or choose another page from the menu.</p><Button icon={RefreshCw} onClick={()=>location.reload()}>Reload page</Button></section>:this.props.children;}
}
