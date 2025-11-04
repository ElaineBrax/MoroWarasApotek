import React, { useEffect, useRef, useState } from 'react';
import {useForm} from "react-hook-form"
import { useNavigate } from 'react-router-dom';
import { Link, NavLink } from "react-router-dom";
import client from '../client';

export default function Login() {
    const {register, handleSubmit, formState:{errors}} = useForm()
    const navigate = useNavigate();

    async function signIn(data){
        try {
            let login = await client.post(`/login`,{
                data:{
                    "username": data.username,
                    "password": data.password
                }
            });
            if(login.status === 200){
                console.log(login.data);
                if(!login.data.token){
                    localStorage.setItem("id_user", login.data.user._id)
                    navigate('/firstLogin');
                }else{
                    localStorage.setItem('token', login.data.token);
                    localStorage.setItem('user', JSON.stringify(login.data.user));
                    alert(`Selamat datang, ${login.data.user.name}`);
                    navigate('/');
                }
                return
            }    
        } catch (error) {
            console.log(error);
            alert('Username atau Password salah');
        }
    } 

    return(
        <>
            <div className="vh-100 d-flex align-items-center justify-content-center bg-light">
                <div className="card shadow p-4 rounded-3" style={{ maxWidth: '400px' }}>
                    <div className="text-center mb-4">
                    <h2>Apotek Moro Waras</h2>
                    <p className="text-muted">Please enter your credentials</p>
                    </div>
                    
                    <form onSubmit={handleSubmit(signIn)}>
                        <input type="text" {...register("username", {required:{value:true, message:"username wajib diisi!"}})} placeholder="username" className="mt-3 mb-3 ps-3 border border-secondary-subtle" style={{borderRadius: "10px", width: "100%", height: "3rem"}}/> <br />
                        {errors.username && <p style={{color: "red"}}>{errors.username.message}</p>}
                        <input type="password" {...register("password", {required:{value:true, message:"Password wajib diisi!"}})} placeholder="Password" className="mt-3 mb-3 ps-3 border border-secondary-subtle" style={{borderRadius: "10px", width: "100%", height: "3rem"}}/> <br />
                        {errors.password && <p style={{color: "red"}}>{errors.password.message}</p>}
                        <button className="btn text-light mt-3 mb-3" type="submit" style={{width: '100%', backgroundColor: "#06083D"}}><b>MASUK</b></button>
                    </form>
                    
                    <hr className="my-4" />
                </div>
            </div>
        </>
    )
}
